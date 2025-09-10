"use client";

import { useState, useEffect } from "react";

export default function BlogForm() {
  const [formData, setFormData] = useState({
    title: "",
    content: "",
    category: "",
    location: {
      province: "",
      district: "",
      ward: "",
    },
    address: "",
    images: [] as File[],
    coverImage: null as File | null,
    rating: {
      quality: 0,
      service: 0,
      price: 0,
      hygiene: 0,
      space: 0,
    },
    pricing: "free",
    foodType: [] as string[],
  });

  const [showPricingDropdown, setShowPricingDropdown] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [captcha, setCaptcha] = useState({ question: "", answer: 0 });
  const [captchaInput, setCaptchaInput] = useState("");
  const [captchaError, setCaptchaError] = useState(false);
  const [uploadedImages, setUploadedImages] = useState<File[]>([]);
  const [receiptImage, setReceiptImage] = useState<File | null>(null);
  const [addressInput, setAddressInput] = useState("");
  const [mapLocation, setMapLocation] = useState<{
    lat: number;
    lng: number;
    address: string;
  } | null>(null);
  const [isMapLoading, setIsMapLoading] = useState(false);
  const [mapError, setMapError] = useState("");

  const GOOGLE_MAPS_API_KEY = "AIzaSyCJnsbQBxAy1goHWDsu5bzOqO4epRMtJqw";

  const generateCaptcha = () => {
    const num1 = Math.floor(Math.random() * 10) + 1;
    const num2 = Math.floor(Math.random() * 10) + 1;
    const operators = ["+", "-", "*"];
    const operator = operators[Math.floor(Math.random() * operators.length)];

    let answer;
    let question;

    switch (operator) {
      case "+":
        answer = num1 + num2;
        question = `${num1} + ${num2} = ?`;
        break;
      case "-":
        answer = num1 - num2;
        question = `${num1} - ${num2} = ?`;
        break;
      case "*":
        answer = num1 * num2;
        question = `${num1} × ${num2} = ?`;
        break;
      default:
        answer = num1 + num2;
        question = `${num1} + ${num2} = ?`;
    }

    setCaptcha({ question, answer });
    setCaptchaInput("");
    setCaptchaError(false);
  };

  const handleMapSearch = async () => {
    if (!addressInput.trim()) {
      setMapError("Vui lòng nhập địa chỉ trước khi tìm kiếm");
      return;
    }

    setIsMapLoading(true);
    setMapError("");

    try {
      console.log("🔍 Debug - Address Input:", addressInput);

      // Skip geocoding API and directly use the address for embed
      const formattedAddress = addressInput.trim();

      console.log(
        "✅ Debug - Using address directly for embed:",
        formattedAddress
      );

      setMapLocation({
        lat: 0, // We don't have exact coordinates, but that's okay for embed
        lng: 0,
        address: formattedAddress,
      });

      // Update form data with the address
      setFormData((prev) => ({ ...prev, address: formattedAddress }));

      console.log("✅ Debug - Map location set successfully");
    } catch (error) {
      console.error("❌ Debug - Catch Block Error:");
      console.error("- Error Type:", typeof error);
      console.error(
        "- Error Message:",
        error instanceof Error ? error.message : String(error)
      );
      console.error("- Full Error:", error);
      setMapError("Có lỗi xảy ra khi tìm kiếm địa chỉ. Vui lòng thử lại.");
    } finally {
      console.log("🔍 Debug - Search completed, setting loading to false");
      setIsMapLoading(false);
    }
  };

  const handleRatingChange = (category: string, value: number) => {
    setFormData((prev) => ({
      ...prev,
      rating: {
        ...prev.rating,
        [category]: value,
      },
    }));
  };

  const handlePricingChange = (value: string) => {
    setFormData((prev) => ({ ...prev, pricing: value }));
    setShowPricingDropdown(value === "paid");
  };

  const handleSubmitClick = (e: React.FormEvent) => {
    e.preventDefault();
    generateCaptcha();
    setShowConfirmModal(true);
  };

  const handleConfirmSubmit = () => {
    // Validate CAPTCHA
    if (parseInt(captchaInput) !== captcha.answer) {
      setCaptchaError(true);
      generateCaptcha(); // Generate new CAPTCHA on error
      return;
    }

    setShowConfirmModal(false);
    setCaptchaInput("");
    setCaptchaError(false);
    // Add your actual form submission logic here
    console.log("Form submitted:", formData);
    alert("Bài viết đã được tạo thành công!");
  };

  const handleCancelSubmit = () => {
    setShowConfirmModal(false);
    setCaptchaInput("");
    setCaptchaError(false);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const remainingSlots = 5 - uploadedImages.length;
    const filesToAdd = files.slice(0, remainingSlots);

    setUploadedImages((prev) => [...prev, ...filesToAdd]);
    setFormData((prev) => ({
      ...prev,
      images: [...prev.images, ...filesToAdd],
    }));
  };

  const handleReceiptUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setReceiptImage(file);
    setFormData((prev) => ({ ...prev, coverImage: file }));
  };

  const removeImage = (index: number) => {
    setUploadedImages((prev) => prev.filter((_, i) => i !== index));
    setFormData((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }));
  };

  const removeReceiptImage = () => {
    setReceiptImage(null);
    setFormData((prev) => ({ ...prev, coverImage: null }));
  };

  const calculateOverallRating = () => {
    const { quality, service, price, hygiene, space } = formData.rating;
    const ratings = [quality, service, price, hygiene, space].filter(
      (rating) => rating > 0
    );
    if (ratings.length === 0) return 0;
    const average =
      ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length;
    return Math.ceil(average * 10) / 10; // Round up to 1 decimal place
  };

  return (
    <div className="container mx-auto p-6 text-base-content">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Form Card - Left Side */}
        <div className="lg:col-span-2">
          <div className="card bg-base-100 shadow-xl border-2 border-dashed border-gray-300">
            <div className="card-body">
              <div className="relative mb-6">
                <h2 className="card-title text-2xl bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent font-bold relative z-10">
                  Chi tiết bài
                </h2>
                <div className="absolute inset-0 bg-gradient-to-r from-purple-100 to-blue-100 opacity-20 rounded-lg transform -skew-y-1"></div>
                <div className="absolute bottom-0 left-0 w-20 h-1 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full"></div>
              </div>

              {/* Title Input */}
              <div className="form-control mb-4 ">
                <fieldset className="fieldset border-2 border-dashed border-purple-300 rounded-lg p-4">
                  <legend className="fieldset-legend bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent font-semibold px-2">
                    📝 Tiêu đề bài
                  </legend>
                  <input
                    type="text"
                    className="input"
                    placeholder="Nhập ở đây"
                  />
                  <p className="label">
                    (Tiêu đề không được quá 50 từ và không được để trống)
                  </p>
                </fieldset>
              </div>

              {/* Content Textarea with Toolbar */}
              <div className="form-control mb-4">
                <label className="label">
                  <span className="label-text font-semibold text-base-content">
                    Nội Dung *
                  </span>
                </label>

                {/* Simple Toolbar */}
                <div className="flex gap-2 mb-2 p-2 border rounded-t-lg bg-base-200">
                  <button
                    type="button"
                    className="btn btn-xs btn-ghost"
                    title="Bold"
                  >
                    <b>B</b>
                  </button>
                  <button
                    type="button"
                    className="btn btn-xs btn-ghost"
                    title="Italic"
                  >
                    <i>I</i>
                  </button>
                  <button
                    type="button"
                    className="btn btn-xs btn-ghost"
                    title="Underline"
                  >
                    <u>U</u>
                  </button>
                  <div className="divider divider-horizontal mx-1"></div>
                  <button type="button" className="btn btn-xs btn-ghost">
                    H1
                  </button>
                  <button type="button" className="btn btn-xs btn-ghost">
                    H2
                  </button>
                  <div className="divider divider-horizontal mx-1"></div>
                  <button type="button" className="btn btn-xs btn-ghost">
                    📋
                  </button>
                  <button type="button" className="btn btn-xs btn-ghost">
                    🔗
                  </button>
                  <button type="button" className="btn btn-xs btn-ghost">
                    📷
                  </button>
                </div>

                <textarea
                  className="textarea textarea-bordered w-full h-40 rounded-t-none"
                  placeholder="Viết nội dung của bạn ở đây..."
                  value={formData.content}
                  onChange={(e) =>
                    setFormData({ ...formData, content: e.target.value })
                  }
                ></textarea>
                <div className="text-xs text-gray-500 mt-1">
                  Cung cấp nội dung chi tiết về quán ăn, món ăn, và trải nghiệm
                  của bạn
                </div>
              </div>

              {/* Location Dropdowns */}
              <div className="form-control mb-4">
                <fieldset className="fieldset border-2 border-dashed border-indigo-300 rounded-lg p-4">
                  <legend className="fieldset-legend bg-gradient-to-r from-indigo-600 to-blue-600 bg-clip-text text-transparent font-semibold px-2">
                    📍 Địa điểm *
                  </legend>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <select
                      className="select select-bordered w-full"
                      defaultValue=""
                    >
                      <option value="">Tỉnh Thành</option>
                      <option>Hà Nội</option>
                      <option>TP. Hồ Chí Minh</option>
                      <option>Đà Nẵng</option>
                    </select>
                    <select
                      className="select select-bordered w-full"
                      defaultValue=""
                    >
                      <option value="">Quận Huyện</option>
                      <option>Ba Đình</option>
                      <option>Hoàn Kiếm</option>
                      <option>Cầu Giấy</option>
                    </select>
                    <select
                      className="select select-bordered w-full"
                      defaultValue=""
                    >
                      <option value="">Phường Xã</option>
                      <option>Phường 1</option>
                      <option>Phường 2</option>
                      <option>Phường 3</option>
                    </select>
                  </div>
                  <p className="label">(Bắt buộc)</p>
                </fieldset>
              </div>

              {/* Address Input */}
              <div className="form-control mb-4">
                <fieldset className="fieldset border-2 border-dashed border-pink-300 rounded-lg p-4">
                  <legend className="fieldset-legend bg-gradient-to-r from-pink-600 to-rose-600 bg-clip-text text-transparent font-semibold px-2">
                    🏠 Địa chỉ cụ thể *
                  </legend>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Nhập địa chỉ cụ thể..."
                      className="input input-bordered flex-1"
                      value={addressInput}
                      onChange={(e) => setAddressInput(e.target.value)}
                    />
                    <button
                      type="button"
                      className={`btn btn-outline ${
                        isMapLoading ? "loading" : ""
                      }`}
                      onClick={handleMapSearch}
                      disabled={isMapLoading}
                    >
                      {isMapLoading ? (
                        <span className="loading loading-spinner loading-sm"></span>
                      ) : (
                        "Điền Map"
                      )}
                    </button>
                  </div>
                  <p className="label">(Bắt buộc)</p>

                  {/* Error Message */}
                  {mapError && (
                    <div className="alert alert-error mt-2">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="stroke-current shrink-0 h-6 w-6"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                      <span className="text-sm">{mapError}</span>
                    </div>
                  )}

                  {/* Google Maps Display */}
                  {mapLocation && (
                    <div className="mt-4">
                      <div className="border rounded-lg overflow-hidden">
                        <div className="bg-base-200 p-2 border-b">
                          <p className="text-sm font-medium text-base-content">
                            📍 Vị trí đã tìm thấy:
                          </p>
                          <p className="text-xs text-gray-600 mt-1">
                            {mapLocation.address}
                          </p>
                        </div>
                        <div className="relative">
                          {/* Try to show embedded map first */}
                          <iframe
                            width="100%"
                            height="250"
                            frameBorder="0"
                            style={{ border: 0 }}
                            src={`https://www.google.com/maps/embed/v1/place?key=${GOOGLE_MAPS_API_KEY}&q=${encodeURIComponent(
                              mapLocation.address
                            )}`}
                            allowFullScreen
                            className="w-full rounded-lg"
                            onError={(e) => {
                              console.log(
                                "🔍 Debug - Iframe failed to load, showing fallback"
                              );
                              // If iframe fails, we could show a fallback
                            }}
                          />

                          {/* Overlay buttons for additional actions */}
                          <div className="absolute top-2 right-2 flex gap-1">
                            <a
                              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                                mapLocation.address
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-xs btn-primary bg-white/90 text-blue-600 border-blue-600 hover:bg-blue-600 hover:text-white"
                              title="Mở trên Google Maps"
                            >
                              🔍
                            </a>
                            <a
                              href={`https://maps.google.com/maps?q=${encodeURIComponent(
                                mapLocation.address
                              )}&t=&z=16&ie=UTF8&iwloc=&output=embed`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-xs btn-outline bg-white/90 text-green-600 border-green-600 hover:bg-green-600 hover:text-white"
                              title="Chỉ đường"
                            >
                              📍
                            </a>
                          </div>

                          {/* Success message below map */}
                          <div className="mt-2 text-center">
                            <div className="text-xs text-green-600 font-medium">
                              ✅ Địa chỉ đã được xác nhận và sẽ được lưu vào bài
                              viết
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </fieldset>
              </div>

              {/* File Uploads */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div className="form-control">
                  <fieldset className="fieldset border-2 border-dashed border-cyan-300 rounded-lg p-4">
                    <legend className="fieldset-legend bg-gradient-to-r from-cyan-600 to-blue-600 bg-clip-text text-transparent font-semibold px-2">
                      📸 Ảnh *
                    </legend>
                    <div className="flex gap-2">
                      <input
                        type="file"
                        className="file-input file-input-bordered w-full"
                        multiple
                        accept="image/*"
                        onChange={handleImageUpload}
                        disabled={uploadedImages.length >= 5}
                      />
                    </div>
                    <p className="label">
                      (Tối đa 5 ảnh - {uploadedImages.length}/5)
                    </p>

                    {/* Image Previews */}
                    {uploadedImages.length > 0 && (
                      <div className="mt-4">
                        <div className="grid grid-cols-2 gap-2">
                          {uploadedImages.map((file, index) => (
                            <div key={index} className="relative group">
                              <img
                                src={URL.createObjectURL(file)}
                                alt={`Preview ${index + 1}`}
                                className="w-full h-20 object-cover rounded border-2 border-dashed border-cyan-200"
                              />
                              <button
                                type="button"
                                onClick={() => removeImage(index)}
                                className="absolute -top-2 -right-2 btn btn-xs btn-circle btn-error text-white opacity-0 group-hover:opacity-100 transition-opacity"
                              >
                                ✕
                              </button>
                              <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-50 text-white text-xs p-1 rounded-b">
                                {file.name.length > 15
                                  ? file.name.substring(0, 15) + "..."
                                  : file.name}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </fieldset>
                </div>

                <div className="form-control">
                  <fieldset className="fieldset border-2 border-dashed border-yellow-300 rounded-lg p-4">
                    <legend className="fieldset-legend bg-gradient-to-r from-yellow-600 to-orange-600 bg-clip-text text-transparent font-semibold px-2">
                      🧾 Ảnh hóa đơn *
                    </legend>
                    <div className="flex gap-2">
                      <input
                        type="file"
                        className="file-input file-input-bordered w-full"
                        accept="image/*"
                        onChange={handleReceiptUpload}
                        disabled={!!receiptImage}
                      />
                    </div>
                    <p className="label">
                      (Tối đa 1 ảnh, dùng để xác thực bài viết)
                    </p>

                    {/* Receipt Image Preview */}
                    {receiptImage && (
                      <div className="mt-4">
                        <div className="relative group">
                          <img
                            src={URL.createObjectURL(receiptImage)}
                            alt="Receipt Preview"
                            className="w-full h-32 object-cover rounded border-2 border-dashed border-yellow-200"
                          />
                          <button
                            type="button"
                            onClick={removeReceiptImage}
                            className="absolute -top-2 -right-2 btn btn-xs btn-circle btn-error text-white opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            ✕
                          </button>
                          <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-50 text-white text-xs p-1 rounded-b">
                            {receiptImage.name.length > 20
                              ? receiptImage.name.substring(0, 20) + "..."
                              : receiptImage.name}
                          </div>
                        </div>
                      </div>
                    )}
                  </fieldset>
                </div>
              </div>

              <div className="text-xs text-gray-500 mb-4">
                (Khi bài viết đã được tạo, vui lòng chờ đội ngũ quản lý xử lý
                duyệt, quá trình này sẽ mất khoảng 1p-10p)
              </div>
            </div>
          </div>
        </div>

        {/* Right Side Cards */}
        <div className="space-y-6">
          {/* Category & Filters Card */}
          <div className="card bg-base-100 shadow-lg border-2 border-dashed border-blue-300">
            <div className="card-body">
              <div className="relative mb-6">
                <h3 className="card-title text-lg bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent font-bold relative z-10">
                  Danh Mục *
                </h3>
                <div className="absolute inset-0 bg-gradient-to-r from-blue-100 to-cyan-100 opacity-25 rounded-lg transform skew-y-1"></div>
                <div className="absolute bottom-0 left-0 w-16 h-1 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full"></div>
              </div>
              <div className="form-control mb-4">
                <fieldset className="fieldset border-2 border-dashed border-emerald-300 rounded-lg p-4">
                  <legend className="fieldset-legend bg-gradient-to-r from-emerald-600 to-green-600 bg-clip-text text-transparent font-semibold px-2">
                    🍽️ Loại bữa ăn *
                  </legend>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="cursor-pointer label justify-start gap-2 text-sm">
                      <input type="checkbox" className="checkbox checkbox-xs" />
                      <span>Sáng</span>
                    </label>
                    <label className="cursor-pointer label justify-start gap-2 text-sm">
                      <input type="checkbox" className="checkbox checkbox-xs" />
                      <span>Trưa</span>
                    </label>
                    <label className="cursor-pointer label justify-start gap-2 text-sm">
                      <input type="checkbox" className="checkbox checkbox-xs" />
                      <span>Tối</span>
                    </label>
                    <label className="cursor-pointer label justify-start gap-2 text-sm">
                      <input type="checkbox" className="checkbox checkbox-xs" />
                      <span>Đêm</span>
                    </label>
                    <label className="cursor-pointer label justify-start gap-2 text-sm">
                      <input type="checkbox" className="checkbox checkbox-xs" />
                      <span>Trưa-Sáng</span>
                    </label>
                    <label className="cursor-pointer label justify-start gap-2 text-sm">
                      <input type="checkbox" className="checkbox checkbox-xs" />
                      <span>Đồ uống</span>
                    </label>
                  </div>
                </fieldset>
              </div>

              <fieldset className="fieldset border-2 border-dashed border-rose-300 rounded-lg p-4">
                <legend className="fieldset-legend bg-gradient-to-r from-rose-600 to-pink-600 bg-clip-text text-transparent font-semibold px-2">
                  🌍 Loại ẩm thực *
                </legend>
                <div className="grid grid-cols-2 gap-2">
                  <label className="cursor-pointer label justify-start gap-2 text-sm">
                    <input type="checkbox" className="checkbox checkbox-xs" />
                    <span>Việt</span>
                  </label>
                  <label className="cursor-pointer label justify-start gap-2 text-sm">
                    <input type="checkbox" className="checkbox checkbox-xs" />
                    <span>Trung</span>
                  </label>
                  <label className="cursor-pointer label justify-start gap-2 text-sm">
                    <input type="checkbox" className="checkbox checkbox-xs" />
                    <span>Thái</span>
                  </label>
                  <label className="cursor-pointer label justify-start gap-2 text-sm">
                    <input type="checkbox" className="checkbox checkbox-xs" />
                    <span>Âu</span>
                  </label>
                  <label className="cursor-pointer label justify-start gap-2 text-sm">
                    <input type="checkbox" className="checkbox checkbox-xs" />
                    <span>Nhật</span>
                  </label>
                  <label className="cursor-pointer label justify-start gap-2 text-sm">
                    <input type="checkbox" className="checkbox checkbox-xs" />
                    <span>Khác</span>
                  </label>
                  <label className="cursor-pointer label justify-start gap-2 text-sm">
                    <input type="checkbox" className="checkbox checkbox-xs" />
                    <span>Hàn</span>
                  </label>
                  <label className="cursor-pointer label justify-start gap-2 text-sm">
                    <input type="checkbox" className="checkbox checkbox-xs" />
                    <span>Mỹ</span>
                  </label>
                </div>
              </fieldset>

              <fieldset className="fieldset border-2 border-dashed border-teal-300 rounded-lg p-4">
                <legend className="fieldset-legend bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent font-semibold px-2">
                  💰 Giá thành *
                </legend>
                <select
                  className="select select-bordered select-sm w-full"
                  defaultValue=""
                >
                  <option>Chọn giá</option>
                  <option>Dưới 50k</option>
                  <option>50k - 100k</option>
                  <option>100k - 200k</option>
                  <option>Trên 200k</option>
                </select>
              </fieldset>
            </div>
          </div>

          {/* Rating Card */}
          <div className="card bg-base-100 shadow-lg border-2 border-dashed border-orange-300">
            <div className="card-body">
              <div className="relative mb-6">
                <h3 className="card-title text-lg bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent font-bold relative z-10">
                  Điểm Rate *
                </h3>
                <div className="absolute inset-0 bg-gradient-to-r from-orange-100 to-red-100 opacity-25 rounded-lg transform -skew-y-1"></div>
                <div className="absolute bottom-0 left-0 w-16 h-1 bg-gradient-to-r from-orange-500 to-red-500 rounded-full"></div>
              </div>
              <div className="space-y-4">
                {[
                  {
                    label: "Chất lượng",
                    color: "text-blue-600",
                    key: "quality",
                  },
                  {
                    label: "Không gian",
                    color: "text-green-600",
                    key: "space",
                  },
                  { label: "Giá cả", color: "text-yellow-600", key: "price" },
                  {
                    label: "Phục vụ",
                    color: "text-purple-600",
                    key: "service",
                  },
                  { label: "Vệ sinh", color: "text-pink-600", key: "hygiene" },
                ].map((item, index) => (
                  <div
                    key={index}
                    className="flex justify-between items-center"
                  >
                    <span className={`text-sm ${item.color} min-w-[80px]`}>
                      {item.label}
                    </span>
                    <div className="rating">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <input
                          key={star}
                          type="radio"
                          name={`rating-${item.key}`}
                          className="mask mask-star-2 bg-orange-400"
                          aria-label={`${star} star`}
                          checked={
                            formData.rating[
                              item.key as keyof typeof formData.rating
                            ] === star
                          }
                          onChange={() => handleRatingChange(item.key, star)}
                        />
                      ))}
                    </div>
                    <span className="text-sm text-gray-500 w-8 text-center">
                      {
                        formData.rating[
                          item.key as keyof typeof formData.rating
                        ]
                      }
                    </span>
                  </div>
                ))}
                <div className="divider"></div>
                <div className="flex justify-between items-center font-semibold">
                  <span className="text-red-600">Điểm Overall</span>
                  <span className="text-red-600">
                    {calculateOverallRating().toFixed(1)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Pricing Card */}
          <div className="card bg-base-100 shadow-lg border-2 border-dashed border-green-300">
            <div className="card-body">
              <div className="relative mb-6">
                <h3 className="card-title text-lg bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent font-bold relative z-10">
                  Bạn có muốn trả phí để bài viết được ưu tiên hiển thị? *
                </h3>
                <div className="absolute inset-0 bg-gradient-to-r from-green-100 to-emerald-100 opacity-25 rounded-lg transform skew-y-1"></div>
                <div className="absolute bottom-0 left-0 w-16 h-1 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full"></div>
              </div>
              <div className="space-y-3">
                <label className="cursor-pointer flex items-center gap-4 p-2 hover:bg-base-200 rounded">
                  <input
                    type="radio"
                    name="pricing"
                    value="free"
                    className="radio radio-sm radio-primary flex-shrink-0"
                    checked={formData.pricing === "free"}
                    onChange={(e) => handlePricingChange(e.target.value)}
                  />
                  <span className="label-text">Không cảm ơn</span>
                </label>
                <label className="cursor-pointer flex items-center gap-4 p-2 hover:bg-base-200 rounded">
                  <input
                    type="radio"
                    name="pricing"
                    value="paid"
                    className="radio radio-sm flex-shrink-0"
                    checked={formData.pricing === "paid"}
                    onChange={(e) => handlePricingChange(e.target.value)}
                  />
                  <span className="label-text">Có, mình muốn !</span>
                </label>

                {/* Conditional Dropdown */}
                {showPricingDropdown && (
                  <div className="ml-8 mt-2 transition-all duration-300 ease-in-out">
                    <select
                      className="select select-bordered select-sm w-full"
                      defaultValue=""
                    >
                      <option value="" disabled>
                        Chọn gói thanh toán
                      </option>
                      <option value="100-1day">100 VNĐ / 1 ngày</option>
                      <option value="500-2day">500 VNĐ / 2 ngày</option>
                      <option value="900-3day">900 VNĐ / 3 ngày</option>
                      <option value="1500-5day">1500 VNĐ / 5 ngày</option>
                      <option value="2500-7day">2500 VNĐ / 7 ngày</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Submit Button */}
              <div className="mt-6">
                <button
                  type="button"
                  onClick={handleSubmitClick}
                  className="btn btn-success w-full text-white font-bold"
                >
                  TẠO BÀI
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="modal modal-open">
          <div className="modal-box">
            <h3 className="font-bold text-lg text-base-content">
              Xác nhận tạo bài viết
            </h3>
            <p className="py-4 text-base-content">
              Bạn có chắc chắn muốn tạo bài viết này không?
              <br />
              <span className="text-sm text-gray-500">
                Sau khi tạo, bài viết sẽ được gửi đến quản trị viên để duyệt.
              </span>
            </p>

            {/* CAPTCHA Section */}
            <div className="border rounded-lg p-4 bg-base-200 mb-4">
              <h4 className="font-semibold text-base-content mb-2">
                Xác thực bảo mật
              </h4>
              <div className="flex items-center gap-4">
                <div className="bg-white p-3 rounded border-2 border-dashed border-gray-400 font-mono text-lg font-bold text-center min-w-[120px] text-black">
                  {captcha.question}
                </div>
                <input
                  type="number"
                  value={captchaInput}
                  onChange={(e) => {
                    setCaptchaInput(e.target.value);
                    setCaptchaError(false);
                  }}
                  className={`input input-bordered w-20 text-center ${
                    captchaError ? "input-error" : ""
                  }`}
                  placeholder="?"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={generateCaptcha}
                  className="btn btn-sm btn-outline"
                  title="Tạo mã mới"
                >
                  🔄
                </button>
              </div>
              {captchaError && (
                <p className="text-error text-sm mt-2">
                  ❌ Kết quả không đúng. Vui lòng thử lại.
                </p>
              )}
              <p className="text-xs text-gray-500 mt-2">
                Vui lòng giải phép tính để xác thực
              </p>
            </div>

            <div className="modal-action">
              <button className="btn btn-ghost" onClick={handleCancelSubmit}>
                Hủy bỏ
              </button>
              <button
                className="btn btn-success text-white"
                onClick={handleConfirmSubmit}
                disabled={!captchaInput.trim()}
              >
                Xác nhận tạo bài
              </button>
            </div>
          </div>
          <div className="modal-backdrop" onClick={handleCancelSubmit}></div>
        </div>
      )}
    </div>
  );
}
