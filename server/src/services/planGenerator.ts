import { callAI } from './aiService';

interface TerrainInfo {
  length?: number;
  width?: number;
  area?: number;
  orientation?: string;
  type?: string;
}

interface HouseInfo {
  houseType?: string;
  floors?: number;
  bedrooms?: number;
  livingRooms?: number;
  kitchens?: number;
  bathrooms?: number;
  hasGarage?: boolean;
  hasPool?: boolean;
  hasTerrace?: boolean;
  hasBalcony?: boolean;
  hasGarden?: boolean;
}

export interface PlanRoom {
  id: string;
  name: string;
  type: string;
  width: number;
  length: number;
  x: number;
  y: number;
  floor: number;
  area: number;
}

export interface GeneratedPlan {
  id: string;
  name: string;
  description: string;
  rooms: PlanRoom[];
  walls: any[];
  doors: any[];
  windows: any[];
  dimensions: {
    totalArea: number;
    builtArea: number;
    floors: number;
    height: number;
  };
  style: string;
  facade: { front: string; back: string; left: string; right: string };
}

// ─── Parser JSON robuste ──────────────────────────────────
function parseJSONFromAI(text: string): any[] | null {
  if (!text) return null;

  // Nettoyage du texte
  const cleaned = text.trim();

  // Tentative 1 : JSON direct dans un bloc ```json ... ```
  const jsonBlockMatch = cleaned.match(/```json\s*([\s\S]*?)\s*```/);
  if (jsonBlockMatch) {
    try {
      const parsed = JSON.parse(jsonBlockMatch[1]);
      return Array.isArray(parsed) ? parsed : [parsed];
    } catch {}
  }

  // Tentative 2 : bloc ``` ... ``` générique
  const codeBlockMatch = cleaned.match(/```\s*([\s\S]*?)\s*```/);
  if (codeBlockMatch) {
    try {
      const parsed = JSON.parse(codeBlockMatch[1]);
      return Array.isArray(parsed) ? parsed : [parsed];
    } catch {}
  }

  // Tentative 3 : Trouver un tableau JSON [ ... ]
  const arrayMatch = cleaned.match(/\[[\s\S]*\]/);
  if (arrayMatch) {
    try {
      const parsed = JSON.parse(arrayMatch[0]);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch {}
  }

  // Tentative 4 : Trouver un objet JSON { ... } (plan unique)
  const objectMatch = cleaned.match(/\{[\s\S]*\}/);
  if (objectMatch) {
    try {
      const parsed = JSON.parse(objectMatch[0]);
      if (parsed && typeof parsed === 'object') return [parsed];
    } catch {}
  }

  // Tentative 5 : Plusieurs objets JSON séparés
  try {
    const multiObjectMatches = cleaned.match(/\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/g);
    if (multiObjectMatches && multiObjectMatches.length >= 1) {
      const plans = multiObjectMatches
        .map((m) => { try { return JSON.parse(m); } catch { return null; } })
        .filter(Boolean);
      if (plans.length > 0) return plans;
    }
  } catch {}

  return null;
}

// ─── Valider et normaliser un plan ───────────────────────
function normalizePlan(plan: any, index: number): GeneratedPlan {
  const letters = ['a', 'b', 'c', 'd'];
  const styleNames = ['Moderne Ouvert', 'Classique Fonctionnel', 'Luxe Contemporain', 'Compact Optimisé'];

  // Normaliser les pièces
  const rooms: PlanRoom[] = (plan.rooms || []).map((r: any, i: number) => ({
    id: r.id || `${plan.id || `plan_${letters[index]}`}_room${i}`,
    name: r.name || `Pièce ${i + 1}`,
    type: r.type || 'other',
    width: Number(r.width) || 4,
    length: Number(r.length) || 4,
    x: Number(r.x) || 0,
    y: Number(r.y) || 0,
    floor: Number(r.floor) || 0,
    area: Number(r.area) || Number((r.width * r.length).toFixed(1)) || 16,
  }));

  const builtArea = rooms.filter(r => r.floor === 0).reduce((s, r) => s + r.area, 0);

  return {
    id: plan.id || `plan_${letters[index] || index}`,
    name: plan.name || `Plan ${(letters[index] || index).toUpperCase()} — ${styleNames[index] || 'Style'}`,
    description: plan.description || `Plan architectural ${styleNames[index] || ''}`,
    rooms,
    walls: plan.walls?.length ? plan.walls : generateWalls(rooms),
    doors: plan.doors?.length ? plan.doors : rooms.map(r => ({ x: r.x + r.width / 2, y: r.y, width: 0.9, rotation: 0 })),
    windows: plan.windows?.length ? plan.windows : rooms
      .filter(r => ['living', 'bedroom', 'kitchen'].includes(r.type))
      .map(r => ({ x: r.x + r.width / 2, y: r.y, width: 1.2, wall: 'south' })),
    dimensions: {
      totalArea: Number(plan.dimensions?.totalArea) || 150,
      builtArea: Number(plan.dimensions?.builtArea) || Math.round(builtArea),
      floors: Number(plan.dimensions?.floors) || 1,
      height: Number(plan.dimensions?.height) || 3,
    },
    style: plan.style || styleNames[index] || 'moderne',
    facade: plan.facade || { front: 'Façade principale', back: 'Façade arrière', left: 'Vue gauche', right: 'Vue droite' },
  };
}

// ─── Générer des plans IA ─────────────────────────────────
export async function generatePlans(
  terrain: TerrainInfo,
  house: HouseInfo,
  freeDescription?: string
): Promise<GeneratedPlan[]> {
  const prompt = buildPlanPrompt(terrain, house, freeDescription);

  console.log('[PlanGenerator] Génération IA en cours...');

  try {
    const response = await callAI([{ role: 'user', content: prompt }]);
    console.log('[PlanGenerator] Réponse IA reçue, parsing...');

    const parsed = parseJSONFromAI(response.content);

    if (parsed && parsed.length > 0) {
      console.log(`[PlanGenerator] ${parsed.length} plans parsés avec succès`);
      // Normaliser et garantir 4 plans
      const normalized = parsed.slice(0, 4).map((p, i) => normalizePlan(p, i));
      while (normalized.length < 4) {
        normalized.push(...generateProceduralPlans(terrain, house).slice(normalized.length, 4));
      }
      return normalized;
    }

    console.warn('[PlanGenerator] Parsing IA échoué, utilisation du fallback procédural');
  } catch (e: any) {
    console.error('[PlanGenerator] Erreur IA:', e.message);
  }

  // Fallback procédural garanti
  return generateProceduralPlans(terrain, house);
}

// ─── Modifier un plan via IA ──────────────────────────────
export async function modifyPlan(
  currentPlan: GeneratedPlan,
  instruction: string
): Promise<GeneratedPlan> {
  const prompt = `Voici le plan actuel en JSON:
\`\`\`json
${JSON.stringify(currentPlan, null, 2)}
\`\`\`

Instruction de modification: "${instruction}"

Applique UNIQUEMENT les modifications demandées et retourne le plan modifié complet en JSON valide.
Commence directement par { sans aucun texte avant.`;

  try {
    const response = await callAI([{ role: 'user', content: prompt }]);
    const parsed = parseJSONFromAI(response.content);
    if (parsed && parsed.length > 0) {
      return normalizePlan(parsed[0], 0);
    }
  } catch (e: any) {
    console.error('[PlanGenerator] Erreur modification:', e.message);
  }

  return currentPlan;
}

// ─── Construire le prompt ─────────────────────────────────
function buildPlanPrompt(terrain: TerrainInfo, house: HouseInfo, description?: string): string {
  const L = terrain.length || 20;
  const W = terrain.width || 15;

  let prompt = `Génère exactement 4 propositions de plans architecturaux (Plan A, B, C, D).

TERRAIN:
- Dimensions: ${L}m x ${W}m = ${L * W}m²
- Orientation: ${terrain.orientation || 'Nord-Sud'}
- Type: ${terrain.type || 'Plat'}

MAISON:
- Type: ${house.houseType || 'Moderne'}
- Étages: ${house.floors || 1}
- Chambres: ${house.bedrooms || 'selon surface'}
- Salons: ${house.livingRooms || 'selon surface'}
- Cuisines: ${house.kitchens || 1}
- Salles de bain: ${house.bathrooms || 'selon chambres'}
- Garage: ${house.hasGarage ? 'Oui (5m x 6m)' : 'Non'}
- Piscine: ${house.hasPool ? 'Oui' : 'Non'}
- Terrasse: ${house.hasTerrace ? 'Oui' : 'Non'}
- Balcon: ${house.hasBalcony ? 'Oui' : 'Non'}
- Jardin: ${house.hasGarden ? 'Oui' : 'Non'}`;

  if (description) {
    prompt += `\n\nDESCRIPTION LIBRE: "${description}"`;
  }

  prompt += `

INSTRUCTIONS CRITIQUES:
1. Retourne UNIQUEMENT un tableau JSON valide, sans aucun texte avant ou après
2. Commence par [ et termine par ]
3. Les positions (x, y) de chaque pièce ne doivent pas se chevaucher
4. Chaque pièce doit avoir: id, name, type, width, length, x, y, floor, area
5. Types de pièces valides: living, bedroom, bathroom, kitchen, garage, terrace, pool, entry, corridor, office, dressing

Exemple de format attendu:
[
  {
    "id": "plan_a",
    "name": "Plan A — Moderne Ouvert",
    "description": "Espace ouvert lumineux",
    "rooms": [
      {"id":"a_living","name":"Salon","type":"living","width":6,"length":5,"x":0,"y":0,"floor":0,"area":30},
      {"id":"a_kitchen","name":"Cuisine","type":"kitchen","width":4,"length":3.5,"x":6.2,"y":0,"floor":0,"area":14},
      {"id":"a_bed1","name":"Chambre 1","type":"bedroom","width":4,"length":4,"x":0,"y":5.2,"floor":0,"area":16},
      {"id":"a_bath","name":"Salle de bain","type":"bathroom","width":2.5,"length":2,"x":4.2,"y":5.2,"floor":0,"area":5}
    ],
    "walls": [{"x1":0,"y1":0,"x2":6,"y2":0,"thickness":0.2}],
    "doors": [{"x":3,"y":0,"width":0.9,"rotation":0}],
    "windows": [{"x":2,"y":0,"width":1.2,"wall":"south"}],
    "dimensions": {"totalArea":${L * W},"builtArea":${Math.round(L * W * 0.7)},"floors":${house.floors || 1},"height":${(house.floors || 1) * 3}},
    "style": "moderne minimaliste",
    "facade": {"front":"Façade moderne","back":"Arrière","left":"Gauche","right":"Droite"}
  }
]`;

  return prompt;
}

// ─── Génération procédurale (fallback) ───────────────────
export function generateProceduralPlans(terrain: TerrainInfo, house: HouseInfo): GeneratedPlan[] {
  const L = terrain.length || 20;
  const W = terrain.width || 15;
  const floors = house.floors || 1;
  const bedrooms = house.bedrooms || Math.max(2, Math.floor((L * W) / 40));
  const bathrooms = house.bathrooms || Math.max(1, Math.ceil(bedrooms / 2));
  const livingRooms = house.livingRooms || 1;

  const styles = [
    { id: 'plan_a', name: 'Plan A — Moderne Ouvert', style: 'moderne minimaliste' },
    { id: 'plan_b', name: 'Plan B — Classique Fonctionnel', style: 'classique fonctionnel' },
    { id: 'plan_c', name: 'Plan C — Luxe Spacieux', style: 'luxe contemporain' },
    { id: 'plan_d', name: 'Plan D — Compact Optimisé', style: 'compact optimisé' },
  ];

  const maxW = W * 0.8;
  const maxL = L * 0.8;

  return styles.map((s, idx) => {
    const scale = [1, 0.95, 1.1, 0.85][idx];
    const rooms: PlanRoom[] = [];
    let curX = 1;
    let curY = 1;

    // Entrée
    rooms.push({ id: `${s.id}_entry`, name: 'Entrée', type: 'entry', width: 2.5, length: 2, x: curX, y: curY, floor: 0, area: 5 });

    // Salon(s)
    for (let lr = 0; lr < livingRooms; lr++) {
      const lW = Math.round(Math.min(7, maxW * 0.45) * scale * 10) / 10;
      const lL = Math.round(Math.min(6, maxL * 0.4) * scale * 10) / 10;
      rooms.push({ id: `${s.id}_living${lr}`, name: lr === 0 ? 'Salon' : `Séjour ${lr + 1}`, type: 'living', width: lW, length: lL, x: curX + (lr * (lW + 0.2)), y: curY + 2.2, floor: 0, area: +(lW * lL).toFixed(1) });
    }

    const livingW = Math.round(Math.min(7, maxW * 0.45) * scale * 10) / 10;
    const livingL = Math.round(Math.min(6, maxL * 0.4) * scale * 10) / 10;

    // Cuisine
    const kW = Math.round(Math.min(5, maxW * 0.32) * scale * 10) / 10;
    const kL = Math.round(Math.min(4, maxL * 0.28) * scale * 10) / 10;
    rooms.push({ id: `${s.id}_kitchen`, name: 'Cuisine', type: 'kitchen', width: kW, length: kL, x: curX + livingW + 0.2, y: curY + 2.2, floor: 0, area: +(kW * kL).toFixed(1) });

    // Couloir
    rooms.push({ id: `${s.id}_corridor`, name: 'Couloir', type: 'corridor', width: 1.2, length: livingL, x: curX, y: curY + 2.2 + livingL + 0.2, floor: 0, area: +(1.2 * livingL).toFixed(1) });

    // Chambres
    for (let b = 0; b < bedrooms; b++) {
      const bFloor = floors > 1 && b >= Math.ceil(bedrooms / 2) ? 1 : 0;
      const bW = Math.round(Math.min(4.5, maxW * 0.28) * scale * 10) / 10;
      const bL = Math.round(Math.min(4.5, maxL * 0.28) * scale * 10) / 10;
      const bX = curX + 1.4 + (b % 3) * (bW + 0.2);
      const bY = curY + 2.2 + livingL + 0.4 + Math.floor(b / 3) * (bL + 0.2);
      rooms.push({ id: `${s.id}_bed${b}`, name: `Chambre ${b + 1}`, type: 'bedroom', width: bW, length: bL, x: bX, y: bY, floor: bFloor, area: +(bW * bL).toFixed(1) });
    }

    // Salles de bain
    for (let bt = 0; bt < bathrooms; bt++) {
      const btFloor = floors > 1 && bt >= Math.ceil(bathrooms / 2) ? 1 : 0;
      rooms.push({ id: `${s.id}_bath${bt}`, name: bt === 0 ? 'Salle de bain' : `SdB ${bt + 1}`, type: 'bathroom', width: 2.5, length: 2, x: curX + bt * 2.7, y: curY + 2.2 + livingL + 5.2, floor: btFloor, area: 5 });
    }

    // Garage
    if (house.hasGarage) {
      rooms.push({ id: `${s.id}_garage`, name: 'Garage', type: 'garage', width: 5.5, length: 6, x: curX + maxW - 5.5, y: curY, floor: 0, area: 33 });
    }

    // Terrasse
    if (house.hasTerrace) {
      rooms.push({ id: `${s.id}_terrace`, name: 'Terrasse', type: 'terrace', width: 6, length: 3, x: curX, y: curY + 2.2 + livingL + 10, floor: 0, area: 18 });
    }

    // Piscine
    if (house.hasPool) {
      rooms.push({ id: `${s.id}_pool`, name: 'Piscine', type: 'pool', width: 8, length: 4, x: curX + maxW - 9, y: curY + maxL - 5, floor: 0, area: 32 });
    }

    const builtArea = rooms.filter(r => r.floor === 0).reduce((sum, r) => sum + r.area, 0);

    return {
      id: s.id,
      name: s.name,
      description: `Conception ${s.style} — ${bedrooms} chambres, ${bathrooms} SdB, ${floors} étage(s)`,
      rooms,
      walls: generateWalls(rooms),
      doors: rooms.map(r => ({ x: r.x + r.width / 2, y: r.y, width: r.type === 'garage' ? 2.4 : 0.9, rotation: 0 })),
      windows: rooms.filter(r => ['living', 'bedroom', 'kitchen', 'office'].includes(r.type))
        .map(r => ({ x: r.x + r.width / 2, y: r.y, width: 1.2, wall: 'south' })),
      dimensions: {
        totalArea: L * W,
        builtArea: Math.round(builtArea),
        floors,
        height: floors * 3,
      },
      style: s.style,
      facade: { front: 'Façade principale', back: 'Façade arrière', left: 'Vue latérale gauche', right: 'Vue latérale droite' },
    };
  });
}

function generateWalls(rooms: PlanRoom[]): any[] {
  return rooms.flatMap(r => [
    { x1: r.x, y1: r.y, x2: r.x + r.width, y2: r.y, thickness: 0.2 },
    { x1: r.x + r.width, y1: r.y, x2: r.x + r.width, y2: r.y + r.length, thickness: 0.2 },
    { x1: r.x, y1: r.y + r.length, x2: r.x + r.width, y2: r.y + r.length, thickness: 0.2 },
    { x1: r.x, y1: r.y, x2: r.x, y2: r.y + r.length, thickness: 0.2 },
  ]);
}
