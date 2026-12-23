export type Diet = "any" | "no-red-meat" | "vegetarian";

export type Recipe = {
  id: string;
  name: string;
  blurb: string;
  minutes: number;
  kind: "red-meat" | "meat" | "veg";
  /** ingredient id -> amount per serving (g, ml or count, matching the ingredient). */
  per: Record<string, number>;
  steps: string;
};

// No recipe uses pork.
export const RECIPES: Recipe[] = [
  { id: "chicken-curry", name: "Chicken curry and rice", blurb: "Potatoes soak up the sauce.", minutes: 50, kind: "meat", per: { chicken: 220, potatoes: 120, onions: 60, tinnedtomato: 100, curry: 4, oil: 10, rice: 90 }, steps: "Brown the chicken, soften onions with curry powder, add tomato and potatoes, simmer 35 minutes. Serve on rice." },
  { id: "chicken-tray", name: "One-tray roast chicken", blurb: "One pan, almost no washing up.", minutes: 55, kind: "meat", per: { chicken: 250, potatoes: 200, carrots: 80, butternut: 120, oil: 10 }, steps: "Toss everything in oil and salt, roast at 200°C for 45 minutes, turning once." },
  { id: "chicken-stew", name: "Chicken and cabbage stew with pap", blurb: "Filling and very cheap per plate.", minutes: 45, kind: "meat", per: { chicken: 180, cabbage: 0.12, onions: 50, tomatoes: 80, maize: 100, oil: 8 }, steps: "Brown chicken, add onion and tomato, then cabbage. Simmer while the pap steams." },
  { id: "bolognese", name: "Spaghetti bolognese", blurb: "Grated carrot stretches the mince.", minutes: 35, kind: "red-meat", per: { mince: 110, spaghetti: 100, tinnedtomato: 120, onions: 50, carrots: 50, oil: 8, cheese: 15 }, steps: "Fry onion, carrot and mince, add tomato, simmer 20 minutes and serve on spaghetti with cheese." },
  { id: "cottage-pie", name: "Cottage pie", blurb: "Mash on top, veg underneath.", minutes: 60, kind: "red-meat", per: { mince: 110, potatoes: 220, milk: 40, frozenveg: 80, onions: 40, cheese: 15 }, steps: "Cook mince with onion and veg, top with mash and cheese, bake until golden." },
  { id: "mince-pap", name: "Savoury mince and pap", blurb: "A weeknight standard.", minutes: 35, kind: "red-meat", per: { mince: 110, maize: 110, tomatoes: 100, onions: 50, spinach: 60, oil: 8 }, steps: "Brown mince with onion and tomato. Wilt spinach on the side and serve with pap." },
  { id: "fish-mash", name: "Hake, mash and veg", blurb: "Light and quick.", minutes: 35, kind: "meat", per: { hake: 150, potatoes: 220, milk: 40, frozenveg: 100, oil: 10 }, steps: "Pan-fry the hake, mash the potatoes with milk, steam the veg." },
  { id: "fishcakes", name: "Pilchard fishcakes", blurb: "A tin of pilchards goes a long way.", minutes: 40, kind: "meat", per: { pilchards: 100, potatoes: 180, eggs: 0.5, onions: 30, oil: 20, carrots: 60, cabbage: 0.08 }, steps: "Mix mashed potato, pilchards, egg and onion. Shape, fry, and serve with slaw." },
  { id: "pilchard-pasta", name: "Tomato pilchard pasta", blurb: "Under half an hour.", minutes: 25, kind: "meat", per: { pilchards: 100, spaghetti: 100, tinnedtomato: 100, onions: 40, spinach: 50 }, steps: "Simmer onion and tomato, fold in pilchards and spinach, toss with spaghetti." },
  { id: "shakshuka", name: "Shakshuka and bread", blurb: "Eggs poached in tomato.", minutes: 30, kind: "veg", per: { eggs: 2, tinnedtomato: 150, tomatoes: 60, onions: 50, bread: 110, oil: 8 }, steps: "Cook down onion and tomatoes, crack in the eggs, cover until set. Dip bread." },
  { id: "bean-stew", name: "Sugar bean stew and rice", blurb: "Soak the beans in the morning.", minutes: 90, kind: "veg", per: { beans: 90, rice: 90, onions: 50, tomatoes: 80, carrots: 60, oil: 10, curry: 2 }, steps: "Soak, then simmer beans until soft. Add the fried onion, carrot and tomato." },
  { id: "dhal", name: "Lentil dhal with spinach", blurb: "Warm, gentle and cheap.", minutes: 40, kind: "veg", per: { lentils: 90, rice: 80, onions: 50, tinnedtomato: 80, spinach: 60, curry: 4, oil: 8 }, steps: "Simmer lentils with curry and tomato for 30 minutes, stir in spinach, serve on rice." },
  { id: "soya-curry", name: "Soya mince curry", blurb: "Bolognese price, without the meat.", minutes: 30, kind: "veg", per: { soya: 70, potatoes: 120, onions: 50, tomatoes: 80, rice: 80, curry: 3, oil: 8 }, steps: "Fry onion and curry, add soya, potato, tomato and water. Simmer until thick." },
  { id: "veg-pasta", name: "Cheesy veg pasta", blurb: "The one children finish.", minutes: 30, kind: "veg", per: { spaghetti: 100, milk: 80, cheese: 35, frozenveg: 100, onions: 30 }, steps: "Boil pasta and veg together, then stir through milk and grated cheese." },
  { id: "butternut-pap", name: "Beans, butternut and pap", blurb: "Sweet, soft and filling.", minutes: 40, kind: "veg", per: { bakedbeans: 130, butternut: 180, maize: 100, onions: 30, oil: 6 }, steps: "Roast or boil the butternut, warm the beans with fried onion, serve on pap." },
  { id: "egg-fried-rice", name: "Egg fried rice", blurb: "Best with yesterday's rice.", minutes: 25, kind: "veg", per: { eggs: 1.5, rice: 100, frozenveg: 100, cabbage: 0.08, onions: 40, oil: 12 }, steps: "Fry onion and cabbage, add veg and cold rice, then scramble the eggs through." },
  { id: "spinach-potato", name: "Potato, spinach and egg hash", blurb: "Crispy potatoes, soft eggs.", minutes: 35, kind: "veg", per: { potatoes: 250, spinach: 80, eggs: 2, onions: 40, oil: 12, cheese: 10 }, steps: "Crisp diced potatoes, add onion and spinach, top with fried eggs and cheese." },
  { id: "lentil-bolognese", name: "Lentil bolognese", blurb: "Rich, red and meat-free.", minutes: 40, kind: "veg", per: { lentils: 70, spaghetti: 100, tinnedtomato: 120, onions: 50, carrots: 60, oil: 8 }, steps: "Simmer lentils with onion, carrot and tomato until thick. Serve on spaghetti." },
];

export function allowed(recipe: Recipe, diet: Diet): boolean {
  if (diet === "vegetarian") return recipe.kind === "veg";
  if (diet === "no-red-meat") return recipe.kind !== "red-meat";
  return true;
}
