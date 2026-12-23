/**
 * The fixed ingredient catalogue. Every recipe is built from these, so the app
 * only ever searches for this list and visitors never trigger extra API calls.
 */
export type Unit = "g" | "ml" | "each";

export type Ingredient = {
  id: string;
  name: string;
  /** Search terms; each costs one API credit per refresh. */
  queries: string[];
  unit: Unit;
  /** Product names must match this. */
  must: RegExp;
  /** Product names matching this are rejected. */
  avoid?: RegExp;
  /** Pack sizes outside this range are ignored. */
  min: number;
  max: number;
  /** Used when a shop sells the item singly and lists no size. */
  eachSize?: number;
};

const prepared = /sauce|soup|flavou?r|crisps|chips|meal kit|ready|salad|baby|pet|dog|cat food|seasoning|spice mix/i;

export const INGREDIENTS: Ingredient[] = [
  { id: "chicken", name: "Chicken pieces", queries: ["chicken drumsticks and thighs", "chicken portions 2kg"], unit: "g", must: /chicken.*(thigh|drum|portion|braai)|(thigh|drum).*chicken/i, avoid: /marinat|espetada|kebab|crumbed|cooked|smoked|offal|sausage|polony|soup|flavou?r/i, min: 700, max: 5000 },
  { id: "mince", name: "Beef mince", queries: ["beef mince 500g", "lean beef mince"], unit: "g", must: /beef.*mince|mince.*beef|^(lean )?mince/i, avoid: /soya|pork|chicken|burger|patt|sausage|ball|pie|topper|curried|per kg/i, min: 400, max: 2000 },
  { id: "hake", name: "Frozen hake", queries: ["frozen hake"], unit: "g", must: /hake/i, avoid: /crumb|batter|finger|cake|smoked|prawn|nugget|tempura|per kg/i, min: 400, max: 2000 },
  { id: "pilchards", name: "Tinned pilchards", queries: ["pilchards in tomato sauce 400g"], unit: "g", must: /pilchard/i, avoid: /spread|cat|dog/i, min: 200, max: 500 },
  { id: "eggs", name: "Eggs", queries: ["eggs 18"], unit: "each", must: /eggs?\b/i, avoid: /noodle|pasta|quail|duck|chocolate|easter|boiled|mayonnaise|substitute|replacer/i, min: 6, max: 36 },
  { id: "soya", name: "Soya mince", queries: ["soya mince"], unit: "g", must: /soya/i, avoid: /sauce|milk|oil|yogh/i, min: 150, max: 1000 },
  { id: "beans", name: "Sugar beans", queries: ["sugar beans 500g", "speckled sugar beans"], unit: "g", must: /sugar beans/i, avoid: /in tomato|baked|canned|tin|curried/i, min: 400, max: 1000 },
  { id: "lentils", name: "Lentils", queries: ["lentils 500g"], unit: "g", must: /lentil/i, avoid: /soup|curry|canned|tin|crisps|chips|salad|sprout|mix/i, min: 400, max: 1000 },
  { id: "bakedbeans", name: "Baked beans", queries: ["baked beans in tomato sauce 410g"], unit: "g", must: /baked beans/i, avoid: /sausage|meatball|viennas|pork|bacon/i, min: 200, max: 500 },
  { id: "rice", name: "White rice", queries: ["white rice 2kg"], unit: "g", must: /rice/i, avoid: /brown|basmati|jasmine|fragrant|risotto|cake|cracker|flour|pudding|milk|vinegar|noodle|instant/i, min: 1000, max: 2500 },
  { id: "spaghetti", name: "Spaghetti", queries: ["spaghetti 500g"], unit: "g", must: /spaghetti/i, avoid: /bolognaise|in tomato|canned|tin|sauce|whole ?wheat|gluten/i, min: 400, max: 1000 },
  { id: "maize", name: "Maize meal", queries: ["super maize meal 2.5kg"], unit: "g", must: /maize meal/i, avoid: /instant|flavou?r|yellow/i, min: 1000, max: 5000 },
  { id: "bread", name: "Brown bread", queries: ["brown bread 700g"], unit: "g", must: /brown.*bread|bread.*brown/i, avoid: /flour|crumb|mix|roll|bun|pita/i, min: 600, max: 800 },
  { id: "potatoes", name: "Potatoes", queries: ["potatoes 2kg"], unit: "g", must: /potato/i, avoid: /sweet|chips|crisps|wedges|mash|frozen|salad|flour|per kg/i, min: 1000, max: 4000 },
  { id: "onions", name: "Onions", queries: ["onions 1kg"], unit: "g", must: /onions?/i, avoid: new RegExp(prepared.source + "|spring|ring|pickled|frozen|dried|per kg", "i"), min: 700, max: 3000 },
  { id: "tomatoes", name: "Fresh tomatoes", queries: ["tomatoes 1kg"], unit: "g", must: /tomato/i, avoid: new RegExp(prepared.source + "|chopped|peeled|paste|puree|tin|canned|cherry|cocktail|sun.?dried|pilchard|bean|per kg", "i"), min: 500, max: 2000 },
  { id: "tinnedtomato", name: "Tinned chopped tomatoes", queries: ["chopped tomatoes 400g", "tinned tomatoes"], unit: "g", must: /(chopped|peeled|diced).*tomato|tomato.*(chopped|peeled|diced)/i, avoid: /paste|puree|bean|pilchard/i, min: 380, max: 420 },
  { id: "carrots", name: "Carrots", queries: ["carrots 1kg"], unit: "g", must: /carrot/i, avoid: new RegExp(prepared.source + "|cake|juice|baby|frozen|peas|per kg", "i"), min: 500, max: 3000 },
  { id: "cabbage", name: "Cabbage", queries: ["cabbage"], unit: "each", must: /cabbage/i, avoid: /shred|slaw|salad|mix|chopped|frozen|per kg/i, min: 1, max: 1, eachSize: 1 },
  { id: "spinach", name: "Spinach", queries: ["spinach bunch", "fresh spinach"], unit: "g", must: /spinach/i, avoid: /creamed|frozen|feta|pasta|quiche|soup|dip|baby|pie/i, min: 180, max: 1000, eachSize: 250 },
  { id: "frozenveg", name: "Frozen mixed veg", queries: ["frozen mixed vegetables 1kg"], unit: "g", must: /(mixed|country).*veg|veg.*mix/i, avoid: /rice|soup|stir|juice|pickle/i, min: 500, max: 2500 },
  { id: "butternut", name: "Butternut", queries: ["butternut"], unit: "g", must: /butternut/i, avoid: /soup|diced|mix|frozen|ravioli|purity|months|baby|veggi|per kg/i, min: 700, max: 3000, eachSize: 1000 },
  { id: "cheese", name: "Cheddar", queries: ["cheddar cheese 400g"], unit: "g", must: /cheddar/i, avoid: /spread|slices|sauce|biscuit|crisps|processed|wedge/i, min: 300, max: 1000 },
  { id: "milk", name: "Full cream milk", queries: ["full cream milk 2l"], unit: "ml", must: /full cream.*milk|milk.*full cream/i, avoid: /powder|flavou?red|condensed|evaporated|chocolate/i, min: 1000, max: 3000 },
  { id: "curry", name: "Curry powder", queries: ["curry powder"], unit: "g", must: /curry/i, avoid: /sauce|paste|rice|noodle|soup|meal|chicken|vegetable|leaves/i, min: 50, max: 250 },
  { id: "oil", name: "Sunflower oil", queries: ["sunflower oil 750ml"], unit: "ml", must: /sunflower.*oil/i, avoid: /spread|olive|pilchard|tuna/i, min: 500, max: 2000 },
];
