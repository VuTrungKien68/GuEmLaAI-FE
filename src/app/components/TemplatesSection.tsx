import React, { useState } from "react";
import { Template } from "../types/capcut";

interface TemplatesSectionProps {
  title?: string;
  categories?: string[];
  onCategorySelect?: (category: string) => void;
  onTemplateSelect?: (templateId: string) => void;
  templates?: Template[];
}

const defaultCategories = [
  "Mẫu mới",
  "Câu chuyện tự cậu",
  "Sự thật bạn chưa biết",
];

const TemplatesSection: React.FC<TemplatesSectionProps> = ({
  title = "Simplify creation with AI templates",
  categories = defaultCategories,
  onCategorySelect,
  onTemplateSelect,
  templates = [],
}) => {
  const [selectedCategory, setSelectedCategory] = useState(categories[0]);

  const handleCategoryClick = (category: string) => {
    setSelectedCategory(category);
    onCategorySelect?.(category);
  };

  return (
    <section className="p-6">
      <h2 className="text-lg font-semibold text-gray-900 mb-6">{title}</h2>

      {/* Template Categories */}
      <div className="flex space-x-4 mb-6">
        {categories.map((category) => (
          <button
            key={category}
            className={`px-4 py-2 rounded-lg text-sm transition-all ${
              selectedCategory === category
                ? "bg-gray-900 text-white"
                : "bg-gray-100 hover:bg-gray-200 text-gray-700"
            }`}
            onClick={() => handleCategoryClick(category)}
          >
            {category}
          </button>
        ))}
      </div>

      {/* Template Content Area */}
      <div className="bg-white rounded-xl border border-gray-200">
        {templates.length > 0 ? (
          <div className="p-6">
            {/* Render templates here when available */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {templates.map((template, index) => (
                <div
                  key={template.id || index}
                  className="bg-gray-50 rounded-lg p-4 hover:bg-gray-100 cursor-pointer transition-colors"
                  onClick={() => onTemplateSelect?.(template.id)}
                >
                  {/* Template content would go here */}
                  <div className="h-32 bg-gray-200 rounded mb-2"></div>
                  <h4 className="font-medium text-sm">{template.title}</h4>
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* Template Preview Placeholder */
          <div className="p-12 text-center">
            <div className="text-gray-400 mb-4">
              <svg
                className="w-16 h-16 mx-auto mb-4"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <p className="text-gray-500">Template preview area</p>
            <p className="text-gray-400 text-sm mt-2">
              Selected category:{" "}
              <span className="font-medium">{selectedCategory}</span>
            </p>
          </div>
        )}
      </div>
    </section>
  );
};

export default TemplatesSection;
