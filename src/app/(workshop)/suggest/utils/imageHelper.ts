export async function urlToBase64(url: string): Promise<string> {
    const res = await fetch(url);
    const blob = await res.blob();
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result!.toString().split(",")[1]);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
}

export async function prepareGeminiImages(imageUrls: string[]) {
    const base64Images = await Promise.all(imageUrls.map(urlToBase64));

    const contents = [
        {
            role: "user",
            parts: base64Images.map((b64) => ({
                inline_data: {
                    mime_type: "image/jpeg",
                    data: b64,
                },
            })),
        },
    ];

    return contents;
}
