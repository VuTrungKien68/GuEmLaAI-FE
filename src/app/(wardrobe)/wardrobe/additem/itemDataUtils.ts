// Utility functions for item data processing
import itemData from "@/../public/item.json";

// Types
export interface Point {
  point: [number, number];
  label: 0 | 1; // 1 = positive, 0 = negative
}

// Helper function to flatten category data from JSON
export const flattenCategoryData = () => {
  const flattened: {
    name: string;
    subcategories: { name: string; category_code: string }[];
  }[] = [];
  const categories = itemData.category;

  Object.entries(categories).forEach(([mainCategory, items]) => {
    // Use the main category as is (already in Vietnamese from JSON)
    const formattedMainCategory = mainCategory;

    // Items is now an array of {name, category_code} objects
    const subcategories = items as { name: string; category_code: string }[];

    flattened.push({
      name: formattedMainCategory,
      subcategories,
    });
  });

  return flattened;
};

// Load data from JSON
export const CATEGORY_DATA = flattenCategoryData();
export const COLOR_DATA = itemData.colors.map((c) => c.name);
export const SIZE_DATA = itemData.sizes.women; // Default to women, can add gender selection later
export const SEASON_DATA = itemData.seasons;
// Deduplicate occasions - sometimes the JSON has duplicates
export const OCCASION_DATA = Array.from(
  new Set(itemData.occasions.map((o: any) => o.name))
).sort();

// Helper function to get hex code for a color name
export const getColorHex = (colorName: string): string => {
  const colorObj = itemData.colors.find(
    (c) => c.name.toLowerCase() === colorName.toLowerCase()
  );
  return colorObj?.hex || "#CCCCCC"; // Default gray if not found
};

// Helper function to get Vietnamese color name
export const getColorDisplayName = (colorName: string): string => {
  const colorObj = itemData.colors.find(
    (c) => c.name.toLowerCase() === colorName.toLowerCase()
  );
  return colorObj?.name_vn || colorName; // Return Vietnamese name if available, fallback to English
};

// Helper function to get Vietnamese category/subcategory name
export const getCategoryVietnameseName = (categoryCode: string): string => {
  // categoryCode format is like "top_Bandeau top"
  // We need to find the item with this category_code and get its name_vn
  for (const [mainCat, items] of Object.entries(itemData.category)) {
    const foundItem = (
      items as Array<{ name: string; name_vn: string; category_code: string }>
    ).find((item) => item.category_code === categoryCode);
    if (foundItem) {
      return foundItem.name_vn;
    }
  }
  return categoryCode; // Fallback to the code itself
};