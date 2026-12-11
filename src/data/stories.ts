export type Story = {
  id: string
  title: string
  genre: string
  cover: string
  accent: string
  synopsis: string
  opening: string
  instruction: string
  choices: string[]
}

export const stories: Story[] = [
  {
    id: 'lettre',
    title: 'La lettre du passé',
    genre: 'Romance',
    cover: '/characters/mila.jpg',
    accent: '#fb7185',
    synopsis:
      "Une lettre sans expéditeur arrive chez toi. Elle raconte une soirée que tu as oubliée, il y a dix ans. Et elle se termine par : « Rendez-vous au même endroit. »",
    opening:
      "Il pleuvait ce soir-là, comme aujourd'hui.\n\nLa lettre était posée sur le paillasson, sans timbre. L'écriture était fine, penchée à droite, et tu as su avant d'ouvrir l'enveloppe que tu l'avais déjà vue. Dix ans plus tôt, dans un carnet oublié sur une table de lycée.\n\n« Tu ne te souviens pas de moi. C'est normal. Moi je me souviens de tout. Le banc, la pluie, la chanson que tu fredonnais en partant. Je t'attends là-bas. »",
    instruction:
      "Tu écris un roman interactif en français, à la deuxième personne, au passé et au présent mêlés. Style littéraire, sensoriel, précis. Tu écris 150 à 200 mots par partie. Tu termines chaque partie par une situation ouverte qui appelle un choix. Tu ne poses jamais de question directe au lecteur hors de l'histoire.",
    choices: ['Aller au banc', 'Brûler la lettre', 'Chercher qui l\'a écrite'],
  },
  {
    id: 'nuitzero',
    title: 'Nuit zéro',
    genre: 'Horreur',
    cover: '/characters/elara.jpg',
    accent: '#a855f7',
    synopsis:
      "À 3 h 07, toutes les lumières de la ville s'éteignent. Puis toutes les portes s'ouvrent. Tu es seul dans l'immeuble, et quelque chose descend les étages.",
    opening:
      "La première chose qui disparaît, c'est le bruit.\n\nLe frigo s'arrête. L'ascenseur se bloque entre deux étages. Les téléphones affichent 3 h 07 et refusent de bouger. Puis, quelque chose que tu n'aurais jamais imaginé : toutes les portes de l'immeuble s'ouvrent en même temps, un claquement sec, un par un, du neuvième jusqu'au tien.\n\nAu-dessus de ta tête, des pas. Lents. Réguliers. Ils descendent.",
    instruction:
      "Tu écris une nouvelle d'horreur en français, à la deuxième personne, au présent. Style sec, tendu, concret. Tu montes la pression sans gore gratuit. Tu écris 150 à 200 mots par partie. Tu termines toujours par une menace immédiate qui force un choix.",
    choices: ['Prendre les escaliers', 'Fermer la porte', 'Appeler quelqu\'un'],
  },
  {
    id: 'derniersouverain',
    title: 'Le dernier souverain',
    genre: 'Fantasy',
    cover: '/characters/sora.jpg',
    accent: '#22d3ee',
    synopsis:
      "Le royaume d'Aether s'effondre. Le dernier roi est mort sans héritier. Dans la salle du trône, une couronne t'attend — et trois maisons prêtes à te tuer pour la prendre.",
    opening:
      "Le trône était plus petit que dans les légendes.\n\nTrois jours après la mort du roi, la grande salle sentait encore le fer et l'encens. Les bannières pendaient, déchirées. Et sur les marches, là où personne n'osait monter, une couronne attendait.\n\nDerrière toi, les portes claquèrent. Une voix, calme, presque aimable :\n\n— Pose-la. Tu ne sais pas ce qu'elle fait à ceux qui la portent.",
    instruction:
      "Tu écris une saga de fantasy en français, à la deuxième personne, au présent. Ton épique mais concret, dialogues vivants, intrigues politiques, magie cohérente. Tu écris 150 à 200 mots par partie. Tu termines chaque partie par une décision à prendre.",
    choices: ['Poser la couronne', 'La porter', 'Demander qui parle'],
  },
]

export function getStory(id: string): Story | undefined {
  return stories.find((s) => s.id === id)
}
