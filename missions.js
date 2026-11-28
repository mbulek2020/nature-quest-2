// Edit missions here. Keep ids stable to preserve existing discoveries.
export const missions = [
  {id:'cloud-shape', icon:'☁️', title:'Cloud Shape', description:'Find a cloud that reminds you of an animal or object. Never point your eyes or camera at the sun.', points:10},
  {id:'tree-shadow', icon:'🌤️', title:'Tree Shadow', description:'Photograph the shadow of a tree on the ground. Stay on a safe path.', points:10},
  {id:'grass-closeup', icon:'🌾', title:'Grass Close-Up', description:'Photograph a little patch of grass up close without pulling any out.', points:10},
  {id:'bark-texture', icon:'🌲', title:'Bark Texture', description:'Photograph the lines, bumps or colors on tree bark. No peeling or touching needed.', points:10},
  {id:'tiny-stone', icon:'🔍', title:'Tiny Stone', description:'Find a stone smaller than your thumbnail and photograph it where it lies.', points:10},
  {id:'yellow-in-nature', icon:'🟡', title:'Yellow in Nature', description:'Find something naturally yellow. Photograph it without picking or touching it.', points:10},
  {id:'seed-pod', icon:'🫘', title:'Seed Pod', description:'Photograph a seed pod or seed head where you find it. Do not open, touch or taste it.', points:20},
  {id:'curled-leaf', icon:'🍁', title:'Curled Leaf', description:'Find a leaf curled like a little boat or tube. Leave it where it is.', points:20},
  {id:'roots-above-ground', icon:'🌳', title:'Visible Roots', description:'Photograph tree roots you can see above the ground. Watch your step and do not climb on them.', points:20},
  {id:'climbing-vine', icon:'🌿', title:'Climbing Vine', description:'Find a vine growing up a tree, fence or other support. Photograph it without touching.', points:20},
  {id:'holes-in-leaf', icon:'🍃', title:'Leaf Windows', description:'Find a leaf with little holes in it. Photograph it without picking it.', points:20},
  {id:'new-growth', icon:'🌱', title:'New Growth', description:'Photograph a tiny new shoot or a fresh leaf growing on a plant. Do not touch.', points:20},
  {id:'dragonfly', icon:'🪰', title:'Dragonfly', description:'Photograph a dragonfly from a safe distance without chasing it. Stay away from water edges.', points:30},
  {id:'two-tone-leaf', icon:'🎨', title:'Two-Tone Leaf', description:'Find one leaf with two different colors. Photograph it where it grows or lies.', points:30},
  {id:'animal-tracks', icon:'🐾', title:'Animal Tracks', description:'Find an animal footprint on a safe, dry path. Photograph it without touching or following it.', points:30},
  {id:'natural-spiral', icon:'🌀', title:'Natural Spiral', description:'Find a spiral or curl made by nature, such as a vine tendril. Photograph it without touching.', points:30},
  {id:'camouflage', icon:'🫥', title:'Camouflage', description:'Find a plant or animal blending into its surroundings. Keep your distance and do not disturb it.', points:40},
  {id:'miniature-landscape', icon:'🏞️', title:'Miniature Landscape', description:'Photograph a tiny patch of nature that looks like a whole little world. Stay on the path; do not move anything.', points:40},
  {id:'three-textures', icon:'🧩', title:'Three Textures', description:'Fit three different natural textures into one photo, such as bark, grass and soil. No touching or rearranging.', points:40},
  {id:'nature-pattern', icon:'🔁', title:'Nature Pattern', description:'Find a repeating pattern in nature: stripes, dots, rows or branching lines. Photograph it without disturbing anything.', points:40}
];
export const maxScore = missions.reduce((sum, mission) => sum + mission.points, 0);
