// Script to parse category codes and reorganize them
const fs = require('fs');

// Read the category_code_json file
const categoryData = require('c:\\Users\\legion\\Downloads\\category_code_json_varchar.json');

// Object to store reorganized categories
const reorganized = {
    "top": [],
    "outerwear": [],
    "fullbody": [],
    "footwear": [],
    "bottom": [],
    "bag": [],
    "accessory": []
};

// Parse each category code
categoryData.forEach(item => {
    const categoryCodeJson = JSON.parse(item.category_code_json);
    const categoryCode = categoryCodeJson.category_code;
    
    // Split by underscore to get category and item name
    const parts = categoryCode.split('_');
    const category = parts[0];
    const itemName = parts.slice(1).join('_'); // In case item name has underscores
    
    // Add to appropriate category
    if (reorganized[category]) {
        reorganized[category].push({
            "name": itemName,
            "category_code": categoryCode
        });
    }
});

// Sort each category by name
Object.keys(reorganized).forEach(key => {
    reorganized[key].sort((a, b) => a.name.localeCompare(b.name));
});

// Output the result
console.log(JSON.stringify(reorganized, null, 4));

// Write to file
fs.writeFileSync('reorganized_categories.json', JSON.stringify(reorganized, null, 4));
console.log('\n✅ Reorganized categories saved to reorganized_categories.json');
