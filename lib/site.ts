/**
 * Content for the homepage, as served by the reference site.
 *
 * The reference reads menu, prices and hours live from the shop's ordering
 * system; this replica ships the same values as static data.
 */

export type Weekday =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

export interface DayHours {
  closed: boolean;
  open: string;
  close: string;
}

export interface Restaurant {
  name: string;
  currency: string;
  locale: string;
  timezone: string;
  phone: string;
  address: string;
  openingHours: Record<Weekday, DayHours>;
}

const daily: DayHours = { closed: false, open: "12:00", close: "22:00" };

export const restaurant: Restaurant = {
  name: "Best Kebab",
  currency: "GBP",
  locale: "en-GB",
  timezone: "Europe/London",
  phone: "+44 1253 824400",
  address: "178 Victoria Road West, Thornton-Cleveleys FY5 3NE",
  openingHours: {
    monday: daily,
    tuesday: daily,
    wednesday: daily,
    thursday: daily,
    friday: daily,
    saturday: daily,
    sunday: daily,
  },
};

export const telHref = "tel:+441253824400";

export const mapsUrl =
  "https://www.google.com/maps/search/?api=1&query=Best%20Kebab%2C%20178%20Victoria%20Road%20West%2C%20Thornton-Cleveleys%20FY5%203NE";

/**
 * Routes that are linked from the original navigation but intentionally not
 * built. Each resolves to the app's 404 page.
 */
export const excludedRoutes = {
  menu: "/menu",
  orderOnline: "/order-online",
} as const;

/** "Order" buttons pointed at the external ordering site; now a local 404. */
export const orderUrl = excludedRoutes.orderOnline;

export const menuAnchor = (anchor: string) =>
  `${excludedRoutes.menu}#${anchor}`;

export const navLinks = [
  { href: "#kebabs", label: "Kebabs" },
  { href: excludedRoutes.menu, label: "Menu" },
  { href: "#deals", label: "Deals" },
  { href: "#find-us", label: "Find us" },
] as const;

export const sections = {
  mealDeals: "s-feb6c46c-6a1b-4434-b988-8655f635d816",
  valueBoxes: "s-2da89192-56b5-4ae0-8b81-8a7e6ac57bfd",
  kebabs: "s-3755777c-301c-437b-8e00-f4c20d7cc00d",
  combiKebabs: "s-62a93bf8-af27-46d0-b040-24cdbe3994b9",
  specialKebabs: "s-7a8930b6-5c51-4841-8103-81a32df395ed",
  donerMeats: "s-5708e3ed-17f3-44e2-8dfc-936d478a0b4d",
  pizzas: "s-1306ab22-5e86-4e25-ae23-efc874a16c53",
  calzones: "s-d9cc6ad5-2d6f-41e6-84c6-1d4fcf6dfc4c",
  garlicBreads: "s-33354152-e94b-40ea-95b8-eda19ff3a1a7",
  burgers: "s-36a6541e-a3a3-4140-ae62-7aaaf042eb52",
  wraps: "s-bc59f111-24e4-4eff-b343-2b1ef5af0e17",
  kidsMeals: "s-d5bf2344-a290-4eb7-a020-f1ef80773b23",
  extrasSides: "s-4741e72c-b7bc-4d50-8f61-533cfb2e2f62",
  desserts: "s-116f628f-24bb-4b1c-b772-00aff3dbbb35",
  drinks: "s-aedec536-8d15-48b3-8a61-86caeb9e4530",
} as const;

export const menuSections = [
  { name: "Meal Deals", anchor: sections.mealDeals },
  { name: "Value Boxes", anchor: sections.valueBoxes },
  { name: "Kebabs", anchor: sections.kebabs },
  { name: "Combi Kebabs", anchor: sections.combiKebabs },
  { name: "Special Kebabs", anchor: sections.specialKebabs },
  { name: "Doner Meats", anchor: sections.donerMeats },
  { name: "Pizzas", anchor: sections.pizzas },
  { name: "Calzones", anchor: sections.calzones },
  { name: "Garlic Breads", anchor: sections.garlicBreads },
  { name: "Burgers", anchor: sections.burgers },
  { name: "Wraps", anchor: sections.wraps },
  { name: "Kids Meals", anchor: sections.kidsMeals },
  { name: "Extras & Sides", anchor: sections.extrasSides },
  { name: "Desserts", anchor: sections.desserts },
  { name: "Drinks", anchor: sections.drinks },
] as const;

export type ChapterKey = "kebab" | "pizza" | "burger";

export interface Chapter {
  key: ChapterKey;
  name: string;
  anchor: string;
  count: number;
  from: number;
}

export const chapters: Chapter[] = [
  {
    key: "kebab",
    name: "Kebabs",
    anchor: sections.kebabs,
    count: 4,
    from: 9.9,
  },
  {
    key: "pizza",
    name: "Pizzas",
    anchor: sections.pizzas,
    count: 28,
    from: 4.9,
  },
  {
    key: "burger",
    name: "Burgers",
    anchor: sections.burgers,
    count: 11,
    from: 5.5,
  },
];

export const kebabs = [
  { id: "ecf6f2a4", name: "Doner Kebab", price: "£9.90" },
  { id: "294eb434", name: "Lamb Shish", price: "£9.90" },
  { id: "5b6e9037", name: "Kofte Kebab", price: "£9.90" },
  { id: "d70b7407", name: "Chicken Kebab", price: "£9.90" },
] as const;

export const deals = [
  {
    id: "a15b94ed",
    section: "Meal Deals",
    anchor: sections.mealDeals,
    name: "Combo Deal 1",
    description: "Cheese burger, chips & can of drink.",
    price: "£9.50",
  },
  {
    id: "62fcffd2",
    section: "Value Boxes",
    anchor: sections.valueBoxes,
    name: "Value Box 1",
    description: "Cheese burger with doner on chips.",
    price: "£9.90",
  },
  {
    id: "b7aaef3a",
    section: "Kids Meals",
    anchor: sections.kidsMeals,
    name: "Kids Meal 1",
    description: "4 chicken nuggets, chips & drink.",
    price: "£5.90",
  },
  {
    id: "5fd928f9",
    section: "Meal Deals",
    anchor: sections.mealDeals,
    name: "Combo Deal 2",
    description: "Chicken fillet burger, chips & can of drink.",
    price: "£9.50",
  },
  {
    id: "a35accf7",
    section: "Value Boxes",
    anchor: sections.valueBoxes,
    name: "Value Box 2",
    description: "Chicken fillet burger with doner on chips.",
    price: "£9.90",
  },
  {
    id: "98a7cc89",
    section: "Kids Meals",
    anchor: sections.kidsMeals,
    name: "Kids Meal 2",
    description: "Doner meat, chips & drink.",
    price: "£5.90",
  },
] as const;
