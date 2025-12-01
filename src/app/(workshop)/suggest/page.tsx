"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Header,
  NavigationSidebar,
  ResponsiveNavigation,
} from "../../components";
import { SuggestionInputMulti } from "./components/SuggestionInputMulti";
import StartScreen from "../generate/components/StartScreen";
import { generateModelEnhancement } from "../../lib/api/workshop";
import { ModelUserResponse, getModelUser } from "../../lib/api/user";
import { useAuth } from "../../contexts/AuthContext";

const DAILY_LIMITS = {
  MODEL_PICTURES: 40,
};

const fileToDataUrl = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
};

const getAccessToken = (): string | null => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("accessToken");
};

const canGenerateModel = (
  modelUserData: ModelUserResponse | null
): { canGenerate: boolean; remaining: number; message: string } => {
  const used = modelUserData?.todayModelPictureCreatedCount || 0;
  const limit = DAILY_LIMITS.MODEL_PICTURES;
  const remaining = Math.max(0, limit - used);

  if (used >= limit) {
    return {
      canGenerate: false,
      remaining: 0,
      message: `Daily model limit reached (${limit}/${limit}). Try again tomorrow!`,
    };
  }

  return {
    canGenerate: true,
    remaining,
    message: `${remaining} of ${limit} attempts remaining`,
  };
};

export default function SuggestPage() {
  const { setUser, isAuthenticated } = useAuth();
  const [modelImageUrl, setModelImageUrl] = useState<string | null>(null);
  const [modelUserData, setModelUserData] = useState<ModelUserResponse | null>(
    null
  );
  const [isLoadingModelUser, setIsLoadingModelUser] = useState(true);
  const [isRestarting, setIsRestarting] = useState(false);

  const ensureToken = useCallback(() => {
    const token = getAccessToken();
    if (!token) {
      throw new Error("Please log in to continue.");
    }
    return token;
  }, []);

  const persistModelToUser = useCallback(
    (fileName?: string, imageUrl?: string) => {
      if (!fileName) return;
      // Get current user from localStorage to maintain all existing data
      const storedUser = localStorage.getItem("user");
      const currentUser = storedUser ? JSON.parse(storedUser) : null;
      
      if (!currentUser) return;
      
      const updated = {
        ...currentUser,
        modelPicture: fileName,
        modelPictureUrl: imageUrl || currentUser.modelPictureUrl,
      };
      setUser(updated);
      localStorage.setItem("user", JSON.stringify(updated));
    },
    [setUser]
  );

  const handleModelFinalized = useCallback(
    async (
      modelUrl: string,
      options?: { originalFile?: File; persist?: boolean; presignedUrl?: string; fileName?: string }
    ) => {
      const { fileName, presignedUrl } = options || {};
      const displayUrl = presignedUrl || modelUrl;
      setModelImageUrl(displayUrl);
      if (fileName) {
        persistModelToUser(fileName, displayUrl);
      }
      setIsRestarting(false);
    },
    [persistModelToUser]
  );

  const handleGenerateModel = useCallback(
    async (file: File) => {
      const token = ensureToken();

      const limitCheck = canGenerateModel(modelUserData);
      if (!limitCheck.canGenerate) {
        throw new Error(limitCheck.message);
      }

      if (modelUserData) {
        setModelUserData({
          ...modelUserData,
          todayModelPictureCreatedCount:
            (modelUserData.todayModelPictureCreatedCount || 0) + 1,
        });
      }

      const imageDataUrl = await fileToDataUrl(file);

      try {
        const response = await generateModelEnhancement(
          { Images: [imageDataUrl] },
          token
        );
        return {
          displayUrl: response.imageUrl,
          presignedUrl: response.imageUrl,
          fileName: response.fileName,
        };
      } catch (err) {
        // rollback optimistic count
        if (modelUserData) {
          setModelUserData({
            ...modelUserData,
            todayModelPictureCreatedCount: Math.max(
              0,
              (modelUserData.todayModelPictureCreatedCount || 1) - 1
            ),
          });
        }
        throw err;
      }
    },
    [ensureToken, modelUserData]
  );

  useEffect(() => {
    const fetchModelUserData = async () => {
      try {
        const token = getAccessToken();
        if (!token) return;
        const response = await getModelUser(token);
        setModelUserData(response);
      } catch (err) {
        console.error("Failed to fetch model user data:", err);
      } finally {
        setIsLoadingModelUser(false);
      }
    };

    if (isLoadingModelUser) {
      fetchModelUserData();
    }
  }, [isLoadingModelUser]);

  useEffect(() => {
    if (!modelImageUrl && modelUserData?.modelPictureUrl) {
      setModelImageUrl(modelUserData.modelPictureUrl);
    }
  }, [modelImageUrl, modelUserData?.modelPictureUrl, modelUserData?.modelPicture]);

  const content = useMemo(() => {
    if (!modelImageUrl) {
      return (
        <div className="flex-1 flex items-center justify-center bg-base-100 p-4 overflow-auto">
          <StartScreen
            onModelFinalized={handleModelFinalized}
            onGenerateModel={handleGenerateModel}
            isAuthenticated={isAuthenticated}
            modelUserData={modelUserData}
            isRestarting={isRestarting}
          />
        </div>
      );
    }

    return <SuggestionInputMulti />;
  }, [
    handleGenerateModel,
    handleModelFinalized,
    isAuthenticated,
    isRestarting,
    modelImageUrl,
    modelUserData,
  ]);

  return (
    <div className="flex flex-col h-screen bg-base-100">
      <Header />
      <ResponsiveNavigation />
      <div className="flex flex-1 overflow-hidden">
        <NavigationSidebar />
        <main className="flex-1 overflow-auto">
          {content}
        </main>
      </div>
    </div>
  );
}
