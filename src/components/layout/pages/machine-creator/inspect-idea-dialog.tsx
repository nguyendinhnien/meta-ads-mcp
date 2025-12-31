
import { useState, useRef, useCallback } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { SparklesIcon } from "@/components/animate-ui/icons/sparkles"
import { cn } from "@/lib/utils"
import { XIcon, UploadIcon, Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { useApiAI } from "@/lib/hooks/use-api-ai"


interface InspectIdeaDialogProps {
  handleAppendIdea: (idea: string) => void;
}

interface UploadedImage {
  id: string;
  base64: string;
  name: string;
}

export function InspectIdeaDialog({
  handleAppendIdea,
}: InspectIdeaDialogProps) {
  const [idea, setIdea] = useState("")
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploadedElements, setUploadedElements] = useState<UploadedImage[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [open, setOpen] = useState(false);

  const { isLoadingGenerate, doAIMachineGenerateIdea } = useApiAI();


  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      await processFiles(files);
    }
    // Reset input value to allow re-uploading the same file
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  const removeImage = (id: string) => {
    setUploadedElements(prev => prev.filter(el => el.id !== id));
  }

  const resizeImageToBase64 = useCallback((file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();

      img.onload = () => {
        try {
          const maxSize = 1024;
          let { width, height } = img;

          if (width > height) {
            if (width > maxSize) {
              height = (height * maxSize) / width;
              width = maxSize;
            }
          } else {
            if (height > maxSize) {
              width = (width * maxSize) / height;
              height = maxSize;
            }
          }

          canvas.width = width;
          canvas.height = height;
          ctx?.drawImage(img, 0, 0, width, height);

          const base64 = canvas.toDataURL('image/jpeg', 0.7);
          resolve(base64);
        } catch (error) {
          reject(error);
        }
      };

      img.onerror = () => {
        reject(new Error('Failed to load image'));
      };

      const originalUrl = URL.createObjectURL(file);
      img.src = originalUrl;

      // Clean up original URL
      const originalOnload = img.onload;
      img.onload = (e) => {
        URL.revokeObjectURL(originalUrl);
        if (originalOnload) originalOnload.call(img, e);
      };
    });
  }, []);

  // Process files helper
  const processFiles = useCallback(async (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    if (fileArray.length === 0) return;

    if (uploadedElements.length + fileArray.length > 1) {
      toast.error('Maximum 1 image allowed');
      return;
    }

    const batchTimestamp = Date.now();
    const filesWithIds = fileArray.map((file, index) => ({
      file,
      uniqueId: `upload-${batchTimestamp}-${index}-${Math.random().toString(36).substring(2, 9)}`,
    }));

    await Promise.all(filesWithIds.map(async ({ file, uniqueId }) => {
      try {
        if (!file.type.startsWith('image/')) {
          toast.error(`${file.name} is not a valid image file`);
          return;
        }

        const maxSize = 5 * 1024 * 1024; // 5MB
        if (file.size > maxSize) {
          toast.error(`${file.name} is too large. Please use files under 5MB.`);
          return;
        }

        const base64 = await resizeImageToBase64(file);

        if (!base64 || !base64.startsWith('data:')) {
          toast.error(`Failed to process ${file.name}`);
          return;
        }

        const newElement: UploadedImage = {
          id: uniqueId,
          base64: base64,
          name: file.name,
        };

        setUploadedElements(prev => [...prev, newElement]);

        // Generate idea from image
        setIsGenerating(true);
        try {
          const response = await doAIMachineGenerateIdea({
            customPrompt: '',
            images: [base64],
            options: {}
          });
          if (response?.prompt) {
            setIdea(response.prompt);
            toast.success('Idea generated successfully');
          }
        } catch (genError) {
          console.error('Failed to generate idea:', genError);
          toast.error('Failed to generate idea from image');
        } finally {
          setIsGenerating(false);
        }

      } catch (error) {
        console.error(`Error processing ${file.name}:`, error);
        toast.error(`Failed to process ${file.name}`);
      }
    }));
  }, [uploadedElements, resizeImageToBase64]);

  const handleAppendIdeaDialog = () => {
    if (idea.trim() === "") {
      toast.error("Idea description cannot be empty");
      return;
    }
    handleAppendIdea(idea.trim());
    setIdea("");
    setOpen(false);
    setUploadedElements([]);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button asChild variant={"ghost"} className="size-5" size="icon">
          {/* <BotIcon size={20} animateOnHover className={cn("cursor-pointer min-w-6 transition-transform duration-200 hover:scale-130", (campaign?.insights?.installs > 0 ? "" : "hidden"))} /> */}
          <SparklesIcon animateOnHover className={cn("cursor-pointer min-w-6 transition-transform duration-200 hover:scale-120 text-purple-500")} />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Generate Idea</DialogTitle>
          <DialogDescription>
            You could upload an image to generate creative ideas based on it.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-3">
            <Label htmlFor="image-upload">Reference Image</Label>
            <div className="flex flex-col items-center gap-4">
              {uploadedElements.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 w-full">
                  {uploadedElements.map((el) => (
                    <div key={el.id} className="relative w-full aspect-video rounded-lg overflow-hidden border bg-muted">
                      <img src={el.base64} alt={el.name} className="w-full h-full object-contain" />
                      <Button
                        variant="destructive"
                        size="icon"
                        className="absolute top-2 right-2 size-8"
                        onClick={() => removeImage(el.id)}
                      >
                        <XIcon className="size-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <Button
                  variant="outline"
                  className="w-full h-32 border-dashed flex flex-col gap-2"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <UploadIcon className="size-8 text-muted-foreground" />
                  <span className="text-muted-foreground">Click to upload image</span>
                </Button>
              )}
              <input
                type="file"
                id="image-upload"
                className="hidden"
                accept="image/*"
                ref={fileInputRef}
                onChange={handleImageUpload}
              />
            </div>
          </div>
          <div className="grid gap-3">
            <Label htmlFor="idea-description">Idea Description</Label>
            <div className="relative">
              <Textarea
                id="idea-description"
                placeholder="Describe your idea or what you want to generate..."
                className="min-h-24"
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
                disabled={isGenerating}
              />
              {isGenerating && (
                <div className="absolute inset-0 bg-background/50 flex items-center justify-center rounded-md">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2Icon className="size-4 animate-spin" />
                    <span>Generating idea...</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <Button type="submit" disabled={isGenerating} onClick={handleAppendIdeaDialog}>
            {isGenerating ? (
              <>
                <Loader2Icon className="mr-2 size-4 animate-spin" />
                Generating...
              </>
            ) : (
              'Append idea'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
