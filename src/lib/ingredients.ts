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

const ZA: Ingredient[] = [
  { id: "chicken", name: "Chicken pieces", queries: ["chicken drumsticks and thighs", "chicken portions 2kg"], unit: "g", must: /chicken.*(thigh|drum|portion|braai)|(thigh|drum).*chicken/i, avoid: /marinat|espetada|kebab|crumbed|cooked|smoked|offal|sausage|polony|soup|flavou?r/i, min: 700, max: 5000 },
  { id: "mince", name: "Beef mince", queries: ["beef mince 500g", "lean beef mince"], unit: "g", must: /beef.*mince|mince.*beef/i, avoid: /soya|chicken|burger|patt|sausage|ball|pie|topper|curried|per kg/i, min: 400, max: 2000 },
  { id: "hake", name: "Frozen hake", queries: ["frozen hake"], unit: "g", must: /hake/i, avoid: /crumb|batter|finger|cake|smoked|prawn|nugget|tempura|per kg/i, min: 400, max: 2000 },
  { id: "pilchards", name: "Tinned pilchards", queries: ["pilchards in tomato sauce 400g"], unit: "g", must: /pilchard/i, avoid: /spread|cat|dog/i, min: 200, max: 500 },
  { id: "eggs", name: "Eggs", queries: ["eggs 18"], unit: "each", must: /eggs?\b/i, avoid: /noodle|pasta|quail|duck|chocolate|easter|boiled|mayonnaise|substitute|replacer/i, min: 6, max: 36 },
  { id: "soya", name: "Soya mince", queries: ["soya mince"], unit: "g", must: /soya/i, avoid: /sauce|milk|oil|yogh/i, min: 150, max: 1000 },
  { id: "beans", name: "Sugar beans", queries: ["sugar beans 500g", "speckled sugar beans"], unit: "g", must: /sugar beans/i, avoid: /in tomato|baked|canned|tin|curried/i, min: 400, max: 1000 },
  { id: "lentils", name: "Lentils", queries: ["lentils 500g"], unit: "g", must: /lentil/i, avoid: /soup|curry|canned|tin|crisps|chips|salad|sprout|mix/i, min: 400, max: 1000 },
  { id: "bakedbeans", name: "Baked beans", queries: ["baked beans in tomato sauce 410g"], unit: "g", must: /baked beans/i, avoid: /sausage|meatball|viennas|chilli|chili|curry|bbq|barbecue|cheese|flavou?r|seasoned/i, min: 200, max: 500 },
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

type Patch = Partial<Ingredient> | null;

/** Other markets reuse the list, changing what is searched and matched. null drops an item. */
const derive = (patches: Record<string, Patch>): Ingredient[] =>
  ZA.flatMap((item) => (patches[item.id] === null ? [] : [{ ...item, ...patches[item.id] }]));

const US = derive({
  chicken: { queries: ["chicken thighs", "chicken drumsticks"], must: /chicken.*(thigh|drum)|(thigh|drum).*chicken/i, avoid: /grilled|teriyaki|marinat|seasoned|cooked|breaded|fried|sausage|soup|broth|ice cream|sundae|cone/i, min: 400, max: 3000 },
  mince: { name: "Ground beef", queries: ["ground beef 1 lb", "ground beef 2 lb"], must: /ground beef/i, avoid: /patt|seasoning|sauce|meatball|burger|cooked|plant|dog|cat food/i, min: 400, max: 2300 },
  hake: { name: "Frozen cod", queries: ["frozen cod fillets"], must: /cod/i, avoid: /breaded|batter|stick|cake|liver|fried|cat|dog/i, min: 300, max: 1400 },
  pilchards: { name: "Canned tuna", queries: ["chunk light tuna 5 oz"], must: /tuna/i, avoid: /salad|kit|cat|dog|frozen|steak|snack|creations/i, min: 110, max: 400 },
  eggs: { queries: ["large eggs 12 count", "eggs 18 count"], avoid: /noodle|quail|duck|liquid|white(s)? carton|boiled|chocolate|candy|substitute|plant|bites/i },
  soya: { name: "Plant-based ground", queries: ["plant based ground"], must: /(plant|meatless|veggie|soy|beyond|impossible).*(ground|crumble)|(ground|crumble).*(plant|meatless|soy)/i, avoid: /sauce|burger|sausage|coffee/i, min: 250, max: 700 },
  beans: { name: "Pinto beans", queries: ["dry pinto beans"], must: /pinto beans/i, avoid: /refried|canned|seasoned|chili|soup/i, min: 400, max: 2000 },
  lentils: { queries: ["dry lentils"], avoid: /soup|curry|canned|chips|salad|ready|pasta|meal|steamed/i, min: 300, max: 1200 },
  bakedbeans: { queries: ["baked beans"], avoid: /sausage|frank|meatball|chilli|chili|curry|bbq|barbecue|cheese|flavou?r|seasoned/i, min: 350, max: 900 },
  rice: { queries: ["long grain white rice 2 lb"], avoid: /brown|basmati|jasmine|risotto|cake|cracker|flour|pudding|instant|minute|ready|second|microw|cauliflower|seasoned|mix|cilantro|fajita|spanish|yellow/i, min: 700, max: 2500 },
  spaghetti: { queries: ["spaghetti pasta 16 oz"], avoid: /sauce|squash|whole ?wheat|gluten|protein|meal|canned|ring/i, min: 400, max: 950 },
  maize: { name: "Cornmeal", queries: ["cornmeal"], must: /corn ?meal|polenta/i, avoid: /mix|muffin|bread|tube|cooked/i, min: 400, max: 2500 },
  bread: { name: "Wheat bread", queries: ["wheat sandwich bread loaf"], must: /wheat.*bread|bread.*wheat/i, avoid: /flour|crumb|mix|bun|roll|pita|frozen/i, min: 450, max: 800 },
  potatoes: { queries: ["russet potatoes 5 lb"], avoid: /sweet|chips|fries|wedge|mash|frozen|salad|flake|canned|hash/i, min: 900, max: 4600 },
  onions: { queries: ["yellow onions bag"], avoid: /ring|diced|chopped|frozen|dried|soup|dip|powder|pickled|green|chip|salsa/i, min: 400, max: 2500 },
  tomatoes: { queries: ["roma tomatoes"], avoid: /sauce|paste|diced|crushed|canned|peeled|soup|cherry|grape|sun.?dried|salsa|ketchup|juice/i, min: 100, max: 1500 },
  tinnedtomato: { name: "Canned diced tomatoes", queries: ["diced tomatoes", "petite diced tomatoes 14.5 oz"], avoid: /chil|paste|puree/i, min: 390, max: 830 },
  carrots: { queries: ["carrots 2 lb bag"], avoid: /cake|juice|baby|frozen|peas|shred|chip|sauce|soup/i, min: 400, max: 2400 },
  cabbage: { queries: ["green cabbage"], must: /green cabbage/i, avoid: /shred|slaw|salad|mix|chopped|frozen|kimchi|roll|soup/i },
  spinach: { queries: ["fresh spinach bag"], avoid: /creamed|frozen|pasta|quiche|soup|dip|wrap|pizza|ravioli|salad|artichoke/i, min: 140, max: 700 },
  frozenveg: { queries: ["frozen mixed vegetables"], must: /mixed veg|vegetable.*(blend|medley)/i, avoid: /rice|soup|stir|juice|pickle|sauce|pasta|canned/i, min: 300, max: 1400 },
  butternut: { name: "Butternut squash", queries: ["butternut squash"], avoid: /soup|diced|cubed|frozen|ravioli|puree|noodle|spiral|mix|baby|pouch|jar|apple|potato|broth|oz/i, min: 400 },
  cheese: { queries: ["cheddar cheese block 16 oz"], avoid: /spread|slice|sauce|cracker|chip|processed|shred|stick|popcorn|mac/i, min: 200, max: 1000 },
  milk: { name: "Whole milk", queries: ["whole milk gallon"], must: /whole.*milk|milk.*whole/i, avoid: /powder|flavou?red|condensed|evaporated|chocolate|almond|oat|cream cheese|yog/i, min: 900, max: 4000 },
  curry: { queries: ["curry powder"], min: 40, max: 250 },
  oil: { name: "Cooking oil", queries: ["vegetable oil 48 fl oz"], must: /(vegetable|canola|sunflower).*oil/i, avoid: /spread|olive|tuna|spray|essential/i, min: 450, max: 3900 },
});

const GB = derive({
  chicken: { queries: ["chicken thighs and drumsticks", "chicken thighs 1kg"], must: /chicken.*(thigh|drum|leg)|(thigh|drum).*chicken/i, avoid: /marinat|seasoned|cooked|breaded|southern|fried|bbq|sauce|soup/i, min: 450, max: 2500 },
  mince: { queries: ["beef mince 500g"], min: 400, max: 1000 },
  hake: { name: "Frozen white fish", queries: ["cod fillets", "white fish fillets"], must: /(cod|hake|pollock|basa|haddock|white fish).*fillet/i, avoid: /breaded|batter|finger|cake|smoked/i, min: 240, max: 1200 },
  pilchards: { name: "Tinned tuna", queries: ["tuna chunks in brine"], must: /tuna/i, avoid: /salad|kit|cat|steak|mayo|snack/i, min: 100, max: 800 },
  eggs: { queries: ["eggs 12 pack", "eggs 15 pack"] },
  soya: { name: "Meat-free mince", queries: ["meat free mince"], must: /(meat.?free|vegan|veggie|plant|soya|quorn).*mince|mince.*(meat.?free|vegan)/i, avoid: /pie|sauce|burger|tart|mincemeat/i, min: 250, max: 600 },
  beans: { name: "Kidney beans", queries: ["red kidney beans"], must: /kidney beans/i, avoid: /chilli|soup|salad|baked/i, min: 200, max: 1000 },
  lentils: { queries: ["red split lentils"], min: 400, max: 2000 },
  bakedbeans: { queries: ["baked beans 415g"], min: 200, max: 500 },
  rice: { queries: ["long grain rice 1kg"], min: 450, max: 2000 },
  spaghetti: { queries: ["spaghetti 500g"] },
  maize: { name: "Polenta", queries: ["polenta"], must: /polenta|corn ?meal/i, avoid: /cooked|ready|block|chips/i, min: 250, max: 1500 },
  bread: { name: "Wholemeal bread", queries: ["wholemeal bread 800g"], must: /wholemeal.*(bread|loaf|sliced)|brown.*bread/i, avoid: /flour|roll|pitta|wrap|muffin|bagel|mix/i, min: 600, max: 800 },
  potatoes: { queries: ["potatoes 2.5kg"] },
  onions: { queries: ["brown onions 1kg"] },
  tomatoes: { queries: ["salad tomatoes", "vine tomatoes"], min: 300, max: 1200 },
  tinnedtomato: { queries: ["chopped tomatoes 400g"] },
  spinach: { queries: ["spinach 250g", "baby spinach"], avoid: /ricotta|tortilla|creamed|frozen|feta|pasta|quiche|soup|dip|pie|pizza|salad|cannelloni|falafel/i, min: 180, max: 500 },
  frozenveg: { queries: ["mixed vegetables", "frozen mixed vegetables"], must: /mixed veg/i, avoid: /water|tinned|grilled|roast|stir|soup|rice|sauce|tenderstem|batchelors/i, min: 500, max: 1500 },
  butternut: { name: "Butternut squash", queries: ["butternut squash"], min: 600 },
  cheese: { queries: ["mature cheddar 400g"] },
  milk: { name: "Whole milk", queries: ["whole milk 4 pints", "whole milk 2l"], must: /whole.*milk|milk.*whole/i, min: 1000, max: 2500 },
  curry: { queries: ["curry powder 100g"] },
  oil: { queries: ["sunflower oil 1 litre"], must: /(sunflower|vegetable|rapeseed).*oil/i, min: 450, max: 2000 },
});

export const INGREDIENTS_BY_MARKET = { us: US, gb: GB, za: ZA };
export const ALL_INGREDIENTS = ZA;
