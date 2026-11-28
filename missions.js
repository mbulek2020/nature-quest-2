// Edit missions here. Keep ids stable to preserve existing discoveries.
export const missions = [
  {id:'big-tree', icon:'🌳', title:'Big Tree', description:'Photograph a big tree.', points:10},
  {id:'fallen-leaf', icon:'🍂', title:'Fallen Leaf', description:'Photograph an interesting leaf on the ground.', points:10},
  {id:'flower', icon:'🌼', title:'Flower', description:'Photograph a colorful flower.', points:10},
  {id:'interesting-rock', icon:'🪨', title:'Interesting Rock', description:'Find a rock with unusual shape, color or texture.', points:10},
  {id:'fallen-branch', icon:'🪵', title:'Fallen Branch', description:'Photograph a branch lying on the ground.', points:10},
  {id:'water-discovery', icon:'🏞️', title:'Water Discovery', description:'Photograph a lake or pond from a safe distance.', points:10},
  {id:'bird', icon:'🐦', title:'Bird', description:'Photograph a bird.', points:20},
  {id:'squirrel', icon:'🐿️', title:'Squirrel', description:'Photograph a squirrel without disturbing it.', points:20},
  {id:'ant', icon:'🐜', title:'Ant', description:'Photograph an ant.', points:20},
  {id:'feather', icon:'🪶', title:'Feather', description:'Photograph a feather without touching it.', points:20},
  {id:'mushroom', icon:'🍄', title:'Mushroom', description:'Photograph a mushroom without touching it.', points:20},
  {id:'palm-tree', icon:'🌴', title:'Palm Tree', description:'Photograph a palm tree.', points:20},
  {id:'butterfly', icon:'🦋', title:'Butterfly', description:'Photograph a butterfly.', points:30},
  {id:'bee', icon:'🐝', title:'Bee', description:'Photograph a bee from a safe distance.', points:30},
  {id:'spiderweb', icon:'🕸️', title:'Spiderweb', description:'Photograph a spiderweb.', points:30},
  {id:'lizard', icon:'🦎', title:'Lizard', description:'Photograph a lizard.', points:30},
  {id:'natures-heart', icon:'💚', title:"Nature’s Heart", description:'Find something naturally heart-shaped.', points:40},
  {id:'secret-letter', icon:'🔤', title:'Secret Letter', description:'Find something resembling a letter of the alphabet.', points:40},
  {id:'giant-leaf', icon:'🌿', title:'Giant Leaf', description:'Find a leaf bigger than your hand.', points:40},
  {id:'mystery-discovery', icon:'✨', title:'Mystery Discovery', description:'Photograph something unusual or surprising in nature.', points:40}
];
export const maxScore = missions.reduce((sum, mission) => sum + mission.points, 0);
