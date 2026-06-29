import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, AuthRequest, requireRole } from '../middleware/auth';
import { testAIConnection, invalidateSettingsCache, AIProvider } from '../services/aiService';

const router = Router();
const prisma = new PrismaClient();

// ─── Statistiques globales ────────────────────────────────
router.get('/stats', authenticate, requireRole('ADMIN'), async (_req: AuthRequest, res: Response) => {
  try {
    const [userCount, projectCount, activeProjects, recentActivities] = await Promise.all([
      prisma.user.count(),
      prisma.project.count(),
      prisma.project.count({ where: { status: { in: ['READY', 'MODIFIED', 'GENERATING'] } } }),
      prisma.activity.findMany({
        orderBy: { createdAt: 'desc' }, take: 20,
        include: { user: { select: { name: true, email: true } }, project: { select: { name: true } } },
      }),
    ]);

    const planCounts = await prisma.user.groupBy({ by: ['plan'], _count: true });

    res.json({
      users: { total: userCount, byPlan: planCounts },
      projects: { total: projectCount, active: activeProjects },
      recentActivities,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Récupérer les paramètres app ─────────────────────────
router.get('/settings', authenticate, requireRole('ADMIN'), async (_req: AuthRequest, res: Response) => {
  try {
    let settings = await prisma.appSettings.findUnique({ where: { id: 'singleton' } });

    if (!settings) {
      settings = await prisma.appSettings.create({
        data: { id: 'singleton' },
      });
    }

    // Masquer les clés sensibles (retourner seulement les premiers/derniers caractères)
    const safe = {
      ...settings,
      openrouterKey: maskKey(settings.openrouterKey),
      openaiKey: maskKey(settings.openaiKey),
      anthropicKey: maskKey(settings.anthropicKey),
      googleKey: maskKey(settings.googleKey),
      stripeSecretKey: maskKey(settings.stripeSecretKey),
      stripeWebhookSecret: maskKey(settings.stripeWebhookSecret),
      // Indiquer si les clés sont configurées
      hasOpenrouterKey: !!settings.openrouterKey,
      hasOpenaiKey: !!settings.openaiKey,
      hasAnthropicKey: !!settings.anthropicKey,
      hasGoogleKey: !!settings.googleKey,
      hasStripeKey: !!settings.stripeSecretKey,
    };

    res.json(safe);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Mettre à jour les paramètres ─────────────────────────
router.patch('/settings', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    const {
      aiProvider, aiModel,
      openrouterKey, openaiKey, anthropicKey, googleKey,
      paymentProvider, stripeSecretKey, stripePublicKey, stripeWebhookSecret,
      paydunya, cinetpay, pricingPlans,
      appName, maintenanceMode,
    } = req.body;

    const updateData: any = { updatedBy: req.userId };

    if (aiProvider) updateData.aiProvider = aiProvider;
    if (aiModel) updateData.aiModel = aiModel;
    if (openrouterKey && !openrouterKey.includes('***')) updateData.openrouterKey = openrouterKey;
    if (openaiKey && !openaiKey.includes('***')) updateData.openaiKey = openaiKey;
    if (anthropicKey && !anthropicKey.includes('***')) updateData.anthropicKey = anthropicKey;
    if (googleKey && !googleKey.includes('***')) updateData.googleKey = googleKey;
    if (paymentProvider) updateData.paymentProvider = paymentProvider;
    if (stripeSecretKey && !stripeSecretKey.includes('***')) updateData.stripeSecretKey = stripeSecretKey;
    if (stripePublicKey) updateData.stripePublicKey = stripePublicKey;
    if (stripeWebhookSecret && !stripeWebhookSecret.includes('***')) updateData.stripeWebhookSecret = stripeWebhookSecret;
    if (paydunya) updateData.paydunya = paydunya;
    if (cinetpay) updateData.cinetpay = cinetpay;
    if (pricingPlans) updateData.pricingPlans = pricingPlans;
    if (appName) updateData.appName = appName;
    if (maintenanceMode !== undefined) updateData.maintenanceMode = maintenanceMode;

    const settings = await prisma.appSettings.upsert({
      where: { id: 'singleton' },
      update: updateData,
      create: { id: 'singleton', ...updateData },
    });

    // Invalider le cache
    invalidateSettingsCache();

    res.json({ message: 'Paramètres mis à jour', updatedAt: settings.updatedAt });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Tester une connexion IA ──────────────────────────────
router.post('/settings/test-ai', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    const { provider, apiKey, model } = req.body;

    if (!provider || !apiKey) {
      return res.status(400).json({ error: 'Provider et clé API requis' });
    }

    const result = await testAIConnection(provider as AIProvider, apiKey, model);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── Liste des utilisateurs ───────────────────────────────
router.get('/users', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = 20;
    const skip = (page - 1) * limit;
    const search = req.query.search as string;

    const where = search ? {
      OR: [
        { email: { contains: search, mode: 'insensitive' as const } },
        { name: { contains: search, mode: 'insensitive' as const } },
      ],
    } : {};

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where, skip, take: limit, orderBy: { createdAt: 'desc' },
        select: {
          id: true, email: true, name: true, role: true, plan: true,
          isActive: true, createdAt: true,
          _count: { select: { projects: true } },
        },
      }),
      prisma.user.count({ where }),
    ]);

    res.json({ users, total, page, pages: Math.ceil(total / limit) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Modifier un utilisateur ──────────────────────────────
router.patch('/users/:id', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    const { role, plan, isActive } = req.body;
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: {
        ...(role && { role }),
        ...(plan && { plan }),
        ...(isActive !== undefined && { isActive }),
      },
    });
    res.json(user);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// ─── Logs d'activité ──────────────────────────────────────
router.get('/activities', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = 50;

    const activities = await prisma.activity.findMany({
      skip: (page - 1) * limit, take: limit, orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { name: true, email: true } },
        project: { select: { name: true } },
      },
    });

    res.json(activities);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Utilitaire masquage clés ─────────────────────────────
function maskKey(key: string | null | undefined): string {
  if (!key) return '';
  if (key.length <= 8) return '***';
  return key.slice(0, 6) + '***' + key.slice(-4);
}

export default router;
