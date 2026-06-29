import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { generateProceduralPlans } from '../src/services/planGenerator';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seed ArchiVision AI...\n');

  // ─── Admin ────────────────────────────────────────────
  const adminPassword = await bcrypt.hash('Admin@2024!', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@archivision.ai' },
    update: {},
    create: {
      email: 'admin@archivision.ai',
      password: adminPassword,
      name: 'Administrateur ArchiVision',
      role: 'ADMIN',
      plan: 'ENTERPRISE',
      isActive: true,
    },
  });
  console.log('✅ Admin créé:', admin.email);

  // ─── Architecte ───────────────────────────────────────
  const archPassword = await bcrypt.hash('Archi@2024!', 12);
  const architect = await prisma.user.upsert({
    where: { email: 'jean.kouassi@archivision.ai' },
    update: {},
    create: {
      email: 'jean.kouassi@archivision.ai',
      password: archPassword,
      name: 'Jean-Baptiste Kouassi',
      role: 'ARCHITECT',
      plan: 'ARCHITECT',
      isActive: true,
    },
  });
  console.log('✅ Architecte créé:', architect.email);

  // ─── Client demo ──────────────────────────────────────
  const clientPassword = await bcrypt.hash('Demo@2024!', 12);
  const client = await prisma.user.upsert({
    where: { email: 'demo@archivision.ai' },
    update: {},
    create: {
      email: 'demo@archivision.ai',
      password: clientPassword,
      name: 'Marie Mensah',
      role: 'USER',
      plan: 'PRO',
      isActive: true,
    },
  });
  console.log('✅ Client demo créé:', client.email);

  // ─── Paramètres App ───────────────────────────────────
  await prisma.appSettings.upsert({
    where: { id: 'singleton' },
    update: {},
    create: {
      id: 'singleton',
      aiProvider: 'openrouter',
      aiModel: 'cognitivecomputations/dolphin-mistral-24b-venice-edition:free',
      paymentProvider: 'stripe',
      appName: 'ArchiVision AI',
      maintenanceMode: false,
      pricingPlans: {
        FREE: { price: 0, currency: 'EUR', projects: 2, aiGenerations: 5, export: false },
        PRO: { price: 29, currency: 'EUR', projects: 20, aiGenerations: 100, export: true },
        ARCHITECT: { price: 79, currency: 'EUR', projects: -1, aiGenerations: 500, export: true, collaboration: true },
        ENTERPRISE: { price: 199, currency: 'EUR', projects: -1, aiGenerations: -1, export: true, collaboration: true, whiteLabel: true },
      },
    },
  });
  console.log('✅ Paramètres app configurés');

  // ─── PROJET TRIPLEX LUXUEUX ───────────────────────────
  const triplexTerrain = {
    length: 35,
    width: 25,
    area: 875,
    orientation: 'Sud-Ouest',
    type: 'FLAT',
  };

  const triplexHouse = {
    houseType: 'TRIPLEX',
    floors: 3,
    bedrooms: 6,
    livingRooms: 3,
    kitchens: 3,
    bathrooms: 5,
    hasGarage: true,
    hasPool: true,
    hasTerrace: true,
    hasBalcony: true,
    hasGarden: true,
  };

  // Générer les plans procéduraux (sans IA pour le seed)
  const triplexPlans = generateProceduralPlans(triplexTerrain, triplexHouse);

  // Plans personnalisés de qualité pour le triplex luxueux
  const luxuryPlans = [
    {
      id: 'triplex_plan_a',
      name: 'Plan A — Triplex Prestige Contemporain',
      description: 'Architecture contemporaine avec grandes baies vitrées, intégration paysagère et finitions haut de gamme',
      style: 'contemporain luxe',
      rooms: [
        // RDC
        { id: 't_entry', name: 'Hall d\'entrée', type: 'entry', width: 4, length: 3.5, x: 1, y: 1, floor: 0, area: 14 },
        { id: 't_living0', name: 'Grand Salon', type: 'living', width: 9, length: 7, x: 1, y: 4.7, floor: 0, area: 63 },
        { id: 't_dining0', name: 'Salle à manger', type: 'living', width: 6, length: 5, x: 10.2, y: 4.7, floor: 0, area: 30 },
        { id: 't_kitchen0', name: 'Cuisine américaine', type: 'kitchen', width: 6, length: 4.5, x: 10.2, y: 9.9, floor: 0, area: 27 },
        { id: 't_bath0', name: 'WC invités', type: 'bathroom', width: 2, length: 1.5, x: 1, y: 11.9, floor: 0, area: 3 },
        { id: 't_office0', name: 'Bureau / Bibliothèque', type: 'office', width: 4, length: 3.5, x: 3.2, y: 11.9, floor: 0, area: 14 },
        { id: 't_garage', name: 'Garage double', type: 'garage', width: 6, length: 6, x: 18, y: 1, floor: 0, area: 36 },
        { id: 't_garden', name: 'Jardin paysager', type: 'terrace', width: 12, length: 8, x: 1, y: 16, floor: 0, area: 96 },
        { id: 't_pool', name: 'Piscine extérieure', type: 'pool', width: 10, length: 5, x: 13, y: 16, floor: 0, area: 50 },
        // 1er étage
        { id: 't_hall1', name: 'Palier 1er étage', type: 'corridor', width: 3, length: 2, x: 1, y: 1, floor: 1, area: 6 },
        { id: 't_living1', name: 'Salon privé', type: 'living', width: 7, length: 5, x: 1, y: 3.2, floor: 1, area: 35 },
        { id: 't_bed1_1', name: 'Suite Parentale', type: 'bedroom', width: 6, length: 5.5, x: 1, y: 8.4, floor: 1, area: 33 },
        { id: 't_dressing1', name: 'Dressing Suite', type: 'dressing', width: 3.5, length: 3, x: 7.2, y: 8.4, floor: 1, area: 10.5 },
        { id: 't_bath1_1', name: 'SdB Suite', type: 'bathroom', width: 3.5, length: 2.5, x: 7.2, y: 11.6, floor: 1, area: 8.75 },
        { id: 't_bed1_2', name: 'Chambre 2', type: 'bedroom', width: 4.5, length: 4, x: 11, y: 3.2, floor: 1, area: 18 },
        { id: 't_bed1_3', name: 'Chambre 3', type: 'bedroom', width: 4.5, length: 4, x: 11, y: 7.4, floor: 1, area: 18 },
        { id: 't_bath1_2', name: 'SdB étage', type: 'bathroom', width: 2.5, length: 2, x: 11, y: 11.6, floor: 1, area: 5 },
        { id: 't_balcon1', name: 'Balcon terrasse', type: 'terrace', width: 8, length: 2.5, x: 1, y: 14, floor: 1, area: 20 },
        // 2e étage
        { id: 't_hall2', name: 'Palier 2e étage', type: 'corridor', width: 3, length: 2, x: 1, y: 1, floor: 2, area: 6 },
        { id: 't_living2', name: 'Espace Lounge rooftop', type: 'living', width: 8, length: 6, x: 1, y: 3.2, floor: 2, area: 48 },
        { id: 't_kitchen2', name: 'Cuisine lounge', type: 'kitchen', width: 4.5, length: 3, x: 9.2, y: 3.2, floor: 2, area: 13.5 },
        { id: 't_bed2_1', name: 'Chambre 4', type: 'bedroom', width: 4.5, length: 4, x: 1, y: 9.4, floor: 2, area: 18 },
        { id: 't_bed2_2', name: 'Chambre 5', type: 'bedroom', width: 4.5, length: 4, x: 5.7, y: 9.4, floor: 2, area: 18 },
        { id: 't_bed2_3', name: 'Chambre 6 / VIP', type: 'bedroom', width: 5, length: 4.5, x: 10.4, y: 9.4, floor: 2, area: 22.5 },
        { id: 't_bath2_1', name: 'SdB 2e étage', type: 'bathroom', width: 2.5, length: 2, x: 1, y: 13.6, floor: 2, area: 5 },
        { id: 't_bath2_2', name: 'SdB VIP', type: 'bathroom', width: 3, length: 2.5, x: 3.7, y: 13.6, floor: 2, area: 7.5 },
        { id: 't_terrace2', name: 'Terrasse rooftop', type: 'terrace', width: 15, length: 4, x: 1, y: 16.2, floor: 2, area: 60 },
      ],
      dimensions: { totalArea: 875, builtArea: 620, floors: 3, height: 10.5 },
      facade: {
        front: 'Grande façade vitrée avec double hauteur et terrasse filante',
        back: 'Façade piscine avec mur végétal et débordement d\'eau',
        left: 'Façade latérale avec loggias superposées',
        right: 'Façade garage et accès secondaire',
      },
    },
  ];

  // Compléter avec les plans procéduraux pour avoir 4 options
  const finalPlans = [
    luxuryPlans[0],
    { ...triplexPlans[1], id: 'triplex_plan_b', name: 'Plan B — Triplex Haussmannien Rénové' },
    { ...triplexPlans[2], id: 'triplex_plan_c', name: 'Plan C — Triplex Méditerranéen' },
    { ...triplexPlans[3], id: 'triplex_plan_d', name: 'Plan D — Triplex Compact High-Tech' },
  ];

  // Estimation budget luxueux
  const luxuryBudget = {
    total: 875000,
    currency: 'EUR',
    breakdown: {
      grosOeuvre: 320000,
      charpenteCouverture: 85000,
      menuiseries: 72000,
      plomberie: 48000,
      electricite: 52000,
      carrelageParquet: 68000,
      peinturePlaterie: 38000,
      cuisinesEquipees: 45000,
      sallesDeBain: 35000,
      piscine: 42000,
      amenagementExterieur: 28000,
      honorairesArchitecte: 62000,
    },
  };

  // Estimation matériaux triplex
  const luxuryMaterials = [
    { category: 'Structure', material: 'Béton armé haute résistance', quantity: 280, unit: 'm³', unitPrice: 180, total: 50400 },
    { category: 'Façade', material: 'Enduit décoratif + bardage composite', quantity: 850, unit: 'm²', unitPrice: 85, total: 72250 },
    { category: 'Toiture', material: 'Toiture terrasse accessible + zinc', quantity: 320, unit: 'm²', unitPrice: 220, total: 70400 },
    { category: 'Menuiseries', material: 'Baies vitrées aluminium triple vitrage', quantity: 45, unit: 'unités', unitPrice: 1400, total: 63000 },
    { category: 'Sols', material: 'Marbre Calacatta + parquet chêne massif', quantity: 620, unit: 'm²', unitPrice: 185, total: 114700 },
    { category: 'Cuisine', material: 'Cuisine sur-mesure Bulthaup', quantity: 3, unit: 'unités', unitPrice: 15000, total: 45000 },
    { category: 'SdB', material: 'Salle de bain haut de gamme Duravit/Hansgrohe', quantity: 5, unit: 'unités', unitPrice: 8500, total: 42500 },
    { category: 'Piscine', material: 'Piscine béton carrelage mosaïque', quantity: 50, unit: 'm²', unitPrice: 840, total: 42000 },
    { category: 'Électricité', material: 'Domotique Legrand + home automation', quantity: 1, unit: 'forfait', unitPrice: 52000, total: 52000 },
    { category: 'Plomberie', material: 'Réseau cuivre + chauffe-eau thermodynamique', quantity: 1, unit: 'forfait', unitPrice: 48000, total: 48000 },
  ];

  // Création du projet triplex
  const triplex = await prisma.project.upsert({
    where: { id: 'seed-triplex-luxe-001' },
    update: {
      plans: finalPlans as any,
      budget: luxuryBudget as any,
      materials: luxuryMaterials as any,
      status: 'READY',
    },
    create: {
      id: 'seed-triplex-luxe-001',
      name: 'Villa Luxia — Triplex Prestige Cotonou',
      description: 'Triplex de luxe 6 chambres avec piscine, rooftop lounge et jardin paysager. Finitions prestige, domotique intégrée, garage double. Projet de référence ArchiVision AI.',
      status: 'READY',
      ownerId: architect.id,
      country: 'BJ',
      isPublic: true,
      isFavorite: true,
      // Terrain
      terrainLength: 35,
      terrainWidth: 25,
      terrainArea: 875,
      terrainOrientation: 'Sud-Ouest',
      terrainType: 'FLAT',
      // Maison
      houseType: 'TRIPLEX',
      floors: 3,
      bedrooms: 6,
      livingRooms: 3,
      kitchens: 3,
      bathrooms: 5,
      hasGarage: true,
      hasPool: true,
      hasTerrace: true,
      hasBalcony: true,
      hasGarden: true,
      freeDescription: 'Triplex de prestige avec espaces de vie distincts par étage, suite parentale avec dressing, rooftop lounge avec cuisine, piscine à débordement, jardins paysagers, garage double, domotique complète.',
      // Plans & estimations
      plans: finalPlans as any,
      activePlan: 'triplex_plan_a',
      budget: luxuryBudget as any,
      materials: luxuryMaterials as any,
    },
  });
  console.log('✅ Projet triplex luxueux créé:', triplex.name);

  // Messages IA demo
  await prisma.aIMessage.createMany({
    skipDuplicates: true,
    data: [
      {
        id: 'seed-msg-001',
        projectId: triplex.id,
        role: 'USER',
        content: 'Génère des plans pour un triplex de luxe avec piscine et rooftop sur un terrain de 35m x 25m à Cotonou',
      },
      {
        id: 'seed-msg-002',
        projectId: triplex.id,
        role: 'ASSISTANT',
        content: 'J\'ai généré 4 propositions de plans pour votre Villa Luxia. Le Plan A — Triplex Prestige Contemporain est particulièrement adapté avec une distribution optimale sur 3 niveaux : RDC de réception avec grand salon de 63m², 1er étage résidentiel avec suite parentale, et rooftop lounge avec terrasse de 60m². La piscine à débordement de 50m² est intégrée au jardin paysager. Budget estimé : 875 000 €.',
        metadata: { plansCount: 4, provider: 'openrouter' } as any,
      },
      {
        id: 'seed-msg-003',
        projectId: triplex.id,
        role: 'USER',
        content: 'Peut-on agrandir la terrasse du rooftop et ajouter un jacuzzi ?',
      },
      {
        id: 'seed-msg-004',
        projectId: triplex.id,
        role: 'ASSISTANT',
        content: 'Absolument ! La terrasse rooftop peut être portée à 80m² (de 60 à 80m²) en utilisant la surface disponible côté est. Pour le jacuzzi, je recommande une intégration en angle nord-est avec une vue dégagée, dimension 2m x 2m. Cela représente un coût additionnel estimé à 18 000 € (jacuzzi spa + installation + dallage antidérapant). Souhaitez-vous que j\'applique ces modifications au Plan A ?',
      },
    ],
  });

  // Activités
  await prisma.activity.createMany({
    skipDuplicates: true,
    data: [
      { id: 'seed-act-001', userId: architect.id, projectId: triplex.id, action: 'PROJECT_CREATED', details: 'Villa Luxia — Triplex Prestige Cotonou' },
      { id: 'seed-act-002', userId: architect.id, projectId: triplex.id, action: 'AI_PLANS_GENERATED', details: '4 plans générés via IA' },
      { id: 'seed-act-003', userId: architect.id, projectId: triplex.id, action: 'ESTIMATE_CALCULATED', details: 'Budget estimé: 875 000 EUR' },
      { id: 'seed-act-004', userId: architect.id, projectId: triplex.id, action: 'PLAN_SELECTED', details: 'Plan A — Triplex Prestige Contemporain' },
    ],
  });

  // Projet supplémentaire pour client demo
  const villaDemo = await prisma.project.upsert({
    where: { id: 'seed-villa-demo-001' },
    update: {},
    create: {
      id: 'seed-villa-demo-001',
      name: 'Villa Moderne — Calavi',
      description: 'Villa 4 chambres avec terrasse et jardin, style contemporain.',
      status: 'READY',
      ownerId: client.id,
      country: 'BJ',
      terrainLength: 25,
      terrainWidth: 20,
      terrainArea: 500,
      terrainOrientation: 'Nord-Sud',
      terrainType: 'FLAT',
      houseType: 'MODERN',
      floors: 2,
      bedrooms: 4,
      livingRooms: 1,
      kitchens: 1,
      bathrooms: 3,
      hasGarage: true,
      hasPool: false,
      hasTerrace: true,
      hasBalcony: true,
      hasGarden: true,
      plans: generateProceduralPlans(
        { length: 25, width: 20, area: 500, orientation: 'Nord-Sud', type: 'FLAT' },
        { houseType: 'MODERN', floors: 2, bedrooms: 4, livingRooms: 1, kitchens: 1, bathrooms: 3, hasGarage: true, hasTerrace: true, hasBalcony: true, hasGarden: true }
      ) as any,
      activePlan: 'plan_a',
    },
  });
  console.log('✅ Projet villa demo créé:', villaDemo.name);

  console.log('\n🎉 Seed terminé avec succès !\n');
  console.log('═══════════════════════════════════════════');
  console.log('📧 Comptes disponibles:');
  console.log('   Admin    : admin@archivision.ai / Admin@2024!');
  console.log('   Architecte: jean.kouassi@archivision.ai / Archi@2024!');
  console.log('   Demo     : demo@archivision.ai / Demo@2024!');
  console.log('═══════════════════════════════════════════');
}

main()
  .catch((e) => { console.error('❌ Erreur seed:', e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
