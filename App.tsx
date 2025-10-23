
import React, { useState, useCallback, useEffect, ChangeEvent, FormEvent } from 'react';
import { generateImage, GenerationOptions, enhancePromptWithNegatives } from './services/geminiService';

// --- Type Definitions ---
type AspectRatio = "9:16" | "16:9" | "1:1" | "4:3" | "3:4";

const ACCESS_CODE = 'mimincantik';

// --- SVG Icons (defined outside components) ---
const UploadIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className || "w-10 h-10 text-gray-500"}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0l-3.75 3.75M12 9.75l3.75 3.75M3 17.25V8.25c0-1.12.93-2.037 2.09-1.928a48.101 48.101 0 013.476.383L7.5 13.5M21 17.25V8.25c0-1.12-.93-2.037-2.09-1.928a48.101 48.101 0 00-3.476.383L16.5 13.5" />
    </svg>
);

const CloseIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={className || "w-4 h-4"}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
);

const ChevronDownIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className || "w-5 h-5"}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
    </svg>
);

const SparklesIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className || "w-5 h-5"}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.898 20.553L16.5 21.75l-.398-1.197a3.375 3.375 0 00-2.456-2.456L12.75 18l1.197-.398a3.375 3.375 0 002.456-2.456L16.5 14.25l.398 1.197a3.375 3.375 0 002.456 2.456L20.25 18l-1.197.398a3.375 3.375 0 00-2.456 2.456z" />
    </svg>
);

const DownloadIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className || "w-5 h-5"}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
    </svg>
);

// --- UI Section Components ---

const ImageShowcase: React.FC = () => {
    // A curated list of high-quality, realistic product images from Unsplash.
    // Refreshed to fix broken links and improve visual appeal.
    const showcaseImages = [
        "https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=1999&auto=format&fit=crop", // watch
        "https://images.unsplash.com/photo-1585386959984-a4155224a1ad?q=80&w=1974&auto=format&fit=crop", // perfume
        "https://images.unsplash.com/photo-1592078615290-033ee584e267?q=80&w=1964&auto=format&fit=crop", // chair
        "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?q=80&w=1964&auto=format&fit=crop", // skincare
        "https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?q=80&w=1964&auto=format&fit=crop", // sneaker
        "https://images.unsplash.com/photo-1510127034890-ba27088e2b81?q=80&w=1974&auto=format&fit=crop", // camera
        "https://images.unsplash.com/photo-1594223274512-ad4803739b7c?q=80&w=1964&auto=format&fit=crop", // handbag
        "https://images.unsplash.com/photo-1546435770-a3e426bf472b?q=80&w=2065&auto=format&fit=crop", // headphones
    ];
  
    // Duplicate the array for a seamless loop
    const imagesToRender = [...showcaseImages, ...showcaseImages];
  
    return (
      <div className="showcase-container my-8">
        <div className="showcase-track">
          {imagesToRender.map((url, index) => (
            <img 
              key={index} 
              src={url} 
              alt={`AI generated product affiliate content example ${index + 1}`} 
              className="showcase-image" 
            />
          ))}
        </div>
      </div>
    );
  };

interface ImageUploadProps {
    onFilesAdd: (files: FileList) => void;
    onFileRemove: (index: number) => void;
    previewUrls: string[];
}

const ImageUpload: React.FC<ImageUploadProps> = ({ onFilesAdd, onFileRemove, previewUrls }) => {
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = React.useRef<HTMLInputElement>(null);
    const MAX_FILES = 5;

    const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            onFilesAdd(e.target.files);
            e.target.value = '';
        }
    };

    const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            onFilesAdd(e.dataTransfer.files);
        }
    }, [onFilesAdd]);

    const handleDragEvents = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragenter" || e.type === "dragover") {
            setIsDragging(true);
        } else if (e.type === "dragleave") {
            setIsDragging(false);
        }
    };

    const triggerFileSelect = () => fileInputRef.current?.click();

    const placeholdersToShow = previewUrls.length < 3 ? 3 - previewUrls.length : (previewUrls.length < MAX_FILES ? 1 : 0);

    return (
        <div className="space-y-4">
            <label className="block text-sm font-medium text-gray-300">Upload Images (Wajib, maks. {MAX_FILES})</label>
            <div
                onDrop={handleDrop}
                onDragEnter={handleDragEvents}
                onDragLeave={handleDragEvents}
                onDragOver={handleDragEvents}
                className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-3"
            >
                {previewUrls.map((url, index) => (
                    <div key={url} className="relative group aspect-square">
                        <img src={url} alt={`Preview ${index + 1}`} className="w-full h-full object-cover rounded-lg shadow-md" />
                        <button
                            onClick={(e) => { e.stopPropagation(); onFileRemove(index); }}
                            className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/80 focus:opacity-100 focus:outline-none"
                            aria-label={`Remove image ${index + 1}`}
                        >
                            <CloseIcon />
                        </button>
                    </div>
                ))}

                {Array.from({ length: placeholdersToShow }).map((_, index) => (
                    <div
                        key={`placeholder-${index}`}
                        onClick={triggerFileSelect}
                        className={`relative aspect-square flex flex-col items-center justify-center text-center p-2 border-2 border-dashed rounded-xl cursor-pointer transition-colors duration-200 ease-in-out
                        ${isDragging ? 'border-purple-500 bg-slate-700/50' : 'border-gray-600 hover:border-gray-500'}`}
                        role="button"
                        aria-label="Upload an image"
                    >
                        <UploadIcon className="w-8 h-8 text-gray-500" />
                        <p className="mt-1 text-xs text-gray-400">Add Image</p>
                    </div>
                ))}
            </div>
            <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/png, image/jpeg, image/webp"
                className="hidden"
                onChange={handleFileChange}
            />
        </div>
    );
};

interface SelectInputProps {
    label: string;
    value: string;
    onChange: (e: ChangeEvent<HTMLSelectElement>) => void;
    children: React.ReactNode;
    name: string;
}

const SelectInput: React.FC<SelectInputProps> = ({ label, value, onChange, children, name }) => (
    <div>
        <label className="block text-sm font-medium text-gray-400 mb-1">{label}</label>
        <div className="relative">
            <select
                name={name}
                value={value}
                onChange={onChange}
                className="appearance-none block w-full bg-slate-800 border-gray-600 rounded-md shadow-sm focus:ring-purple-500 focus:border-purple-500 sm:text-sm p-2.5"
            >
                {children}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-400">
                <ChevronDownIcon className="w-4 h-4" />
            </div>
        </div>
    </div>
);


// --- Main Application Component ---
const MainApp: React.FC = () => {
    const [imageFiles, setImageFiles] = useState<File[]>([]);
    const [previewUrls, setPreviewUrls] = useState<string[]>([]);
    const [aspectRatio, setAspectRatio] = useState<AspectRatio>("9:16");
    const [prompt, setPrompt] = useState<string>('');
    const [generatedImage, setGeneratedImage] = useState<string[] | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [isEnhancing, setIsEnhancing] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [installPrompt, setInstallPrompt] = useState<any>(null);

    const [optionalRequests, setOptionalRequests] = useState<GenerationOptions>({
        modelGender: '',
        imageStyle: '',
        location: '',
        cameraAngle: '',
        ethnicity: '',
        age: '',
    });
    const [showOptional, setShowOptional] = useState(false);

    const handleOptionalChange = (e: ChangeEvent<HTMLSelectElement>) => {
        const { name, value } = e.target;
        setOptionalRequests(prev => ({ ...prev, [name]: value }));
    };

    useEffect(() => {
        const handleBeforeInstallPrompt = (e: Event) => {
          e.preventDefault();
          setInstallPrompt(e);
        };
        window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
        return () => {
          window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
        };
      }, []);

    useEffect(() => {
        const newUrls = imageFiles.map(file => URL.createObjectURL(file));
        setPreviewUrls(newUrls);
        return () => {
            newUrls.forEach(url => URL.revokeObjectURL(url));
        };
    }, [imageFiles]);

    const handleImagesAdd = (files: FileList) => {
        const newFiles = Array.from(files);
        setImageFiles(prevFiles => {
            const combined = [...prevFiles, ...newFiles];
            return combined.slice(0, 5);
        });
    };
    
    const handleImageRemove = (indexToRemove: number) => {
        setImageFiles(prevFiles => prevFiles.filter((_, index) => index !== indexToRemove));
    };

    const handleInstallClick = async () => {
        if (!installPrompt) return;
        installPrompt.prompt();
        const { outcome } = await installPrompt.userChoice;
        if (outcome === 'accepted') {
          console.log('User accepted the A2HS prompt');
        } else {
          console.log('User dismissed the A2HS prompt');
        }
        setInstallPrompt(null);
    };

    const handleEnhance = async () => {
        if (!prompt.trim() || isEnhancing) return;
        
        setIsEnhancing(true);
        setError(null);
        try {
            const enhanced = await enhancePromptWithNegatives(prompt, imageFiles.length > 0 ? imageFiles : null);
            const newPrompt = `${enhanced.positive_prompt} --no ${enhanced.negative_prompt}`;
            setPrompt(newPrompt);
        } catch (e) {
            const err = e as Error;
            setError(err.message || 'Failed to enhance prompt.');
            console.error(e);
        } finally {
            setIsEnhancing(false);
        }
    };

    const handleGenerate = async () => {
        if (imageFiles.length === 0) {
            setError("Woy, masukin dulu atuh gambar referensinya, biar AI-nya gak bingung mau ngapain. Santuy...");
            return;
        }
        if (!navigator.onLine) {
            setError("You are offline. An internet connection is required to generate images.");
            return;
        }
        if (!prompt) {
            setError("Please enter a prompt.");
            return;
        }
        setIsLoading(true);
        setError(null);
        setGeneratedImage(null);

        try {
            const imageUrls = await generateImage(prompt, imageFiles, aspectRatio, optionalRequests);
            setGeneratedImage(imageUrls);
        } catch (e) {
            const err = e as Error;
            setError(err.message || 'An unknown error occurred.');
            console.error(e);
        } finally {
            setIsLoading(false);
        }
    };

    const handleDownload = (imageUrl: string) => {
        if (!imageUrl) return;
        const link = document.createElement('a');
        link.href = imageUrl;
        link.download = `gcdsquad-ai-output-${Date.now()}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const aspectRatios: AspectRatio[] = ["9:16", "16:9", "1:1", "4:3", "3:4"];

    return (
        <div className="min-h-screen main-bg text-white font-sans flex flex-col">
            <main className="flex-grow max-w-4xl mx-auto p-4 md:p-8 w-full">
                <header className="text-center mb-4">
                    <div className="inline-block">
                        <h1 className="text-4xl md:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500">GCDSQUAD AI</h1>
                        <p className="text-slate-400 mt-2 italic">Karena hidup hanya sekali, jangan sampai gak ngerti Ai</p>
                    </div>
                    {installPrompt && (
                        <div className="mt-4">
                            <button
                                onClick={handleInstallClick}
                                className="inline-flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
                                title="Install App for Fullscreen Experience"
                            >
                                <DownloadIcon className="w-5 h-5" />
                                <span>Install App</span>
                            </button>
                        </div>
                    )}
                </header>

                <ImageShowcase />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* --- Left Column: Controls --- */}
                    <div className="space-y-6">
                        <ImageUpload onFilesAdd={handleImagesAdd} onFileRemove={handleImageRemove} previewUrls={previewUrls} />
                        
                        <div>
                            <label htmlFor="prompt" className="block text-sm font-medium text-gray-300">Prompt</label>
                            <div className="relative mt-1">
                                <textarea
                                    id="prompt"
                                    value={prompt}
                                    onChange={(e) => setPrompt(e.target.value)}
                                    placeholder="cth: Foto produk gamis wanita bahan crinkle, gaya ootd hijab, background studio aesthetic, pencahayaan lembut"
                                    className="block w-full bg-slate-800 border-gray-600 rounded-md shadow-sm focus:ring-purple-500 focus:border-purple-500 sm:text-sm p-3 pb-10 h-40 resize-none pr-40 placeholder:text-xs placeholder:italic"
                                />
                                <div className="absolute bottom-2 right-2">
                                    <button
                                        onClick={handleEnhance}
                                        disabled={isEnhancing || !prompt}
                                        className="flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors bg-slate-700 hover:bg-slate-600 text-slate-300 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {isEnhancing ? (
                                            <>
                                                <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                </svg>
                                                <span>Menyempurnakan...</span>
                                            </>
                                        ) : (
                                            <>
                                                <SparklesIcon className="w-4 h-4" />
                                                <span>Sempurnakan Prompt</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* --- Optional Requests --- */}
                        <div className="space-y-4 bg-slate-800/50 p-4 rounded-lg">
                             <button onClick={() => setShowOptional(!showOptional)} className="flex justify-between items-center w-full text-left font-semibold text-gray-300">
                                <span>Request Tambahan (Opsional)</span>
                                <ChevronDownIcon className={`w-5 h-5 transition-transform ${showOptional ? 'rotate-180' : ''}`} />
                            </button>
                            {showOptional && (
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 pt-4 border-t border-slate-700">
                                     <SelectInput label="Model" name="modelGender" value={optionalRequests.modelGender} onChange={handleOptionalChange}>
                                        <option value="">Pilih...</option>
                                        <option value="cewek">Cewek</option>
                                        <option value="cowok">Cowok</option>
                                    </SelectInput>
                                    <SelectInput label="Gaya" name="imageStyle" value={optionalRequests.imageStyle} onChange={handleOptionalChange}>
                                        <option value="">Pilih...</option>
                                        <option value="formal">Formal</option>
                                        <option value="santai">Santai</option>
                                        <option value="sporty">Sporty</option>
                                        <option value="elegan">Elegan</option>
                                    </SelectInput>
                                    <SelectInput label="Tempat" name="location" value={optionalRequests.location} onChange={handleOptionalChange}>
                                        <option value="">Pilih...</option>
                                        <option value="indoor">Indoor</option>
                                        <option value="outdoor">Outdoor</option>
                                    </SelectInput>
                                    <SelectInput label="Angle Kamera" name="cameraAngle" value={optionalRequests.cameraAngle} onChange={handleOptionalChange}>
                                        <option value="">Pilih...</option>
                                        <option value="Eye-level shot">Eye-level</option>
                                        <option value="Low-angle shot">Low-angle</option>
                                        <option value="High-angle shot">High-angle</option>
                                        <option value="Full-body shot">Full Body (No Crop)</option>
                                        <option value="Close-up shot">Close-up</option>
                                    </SelectInput>
                                    <SelectInput label="Wajah" name="ethnicity" value={optionalRequests.ethnicity} onChange={handleOptionalChange}>
                                        <option value="">Pilih...</option>
                                        <option value="asia">Asia</option>
                                        <option value="eropa">Eropa</option>
                                        <option value="india">India</option>
                                        <option value="afrika">Afrika</option>
                                        <option value="arab">Arab</option>
                                    </SelectInput>
                                    <SelectInput label="Usia" name="age" value={optionalRequests.age} onChange={handleOptionalChange}>
                                        <option value="">Pilih...</option>
                                        <option value="anak-anak">Anak-anak</option>
                                        <option value="remaja">Remaja</option>
                                        <option value="dewasa muda">Dewasa Muda</option>
                                        <option value="dewasa">Dewasa</option>
                                        <option value="tua">Tua</option>
                                    </SelectInput>
                                </div>
                            )}
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-300">Orientation</label>
                            {imageFiles.length > 0 && (
                                <p className="text-xs text-slate-400 mt-1">Note: The selected orientation is a strong suggestion for the AI.</p>
                            )}
                            <div className="grid grid-cols-5 gap-2 mt-2">
                                {aspectRatios.map((ar) => (
                                    <button
                                        key={ar}
                                        onClick={() => setAspectRatio(ar)}
                                        className={`px-3 py-2 text-sm rounded-md transition-colors duration-200 ${
                                            aspectRatio === ar ? 'bg-purple-600 text-white' : 'bg-slate-700 hover:bg-slate-600'
                                        }`}
                                    >
                                        {ar}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <button
                            onClick={handleGenerate}
                            disabled={isLoading || imageFiles.length === 0}
                            title={imageFiles.length === 0 ? "Upload gambar dulu ya" : "Generate Image"}
                            className="w-full flex items-center justify-center bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-bold py-3 px-4 rounded-xl shadow-lg transition-transform transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isLoading ? (
                                <>
                                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                Generating...
                                </>
                            ) : (
                                'Generate'
                            )}
                        </button>
                    </div>

                    {/* --- Right Column: Result --- */}
                    <div className="flex flex-col items-center justify-center bg-slate-800 rounded-xl p-4 min-h-[300px] md:min-h-0">
                        {isLoading && (
                             <div className="text-center text-slate-400">
                                <SparklesIcon className="w-12 h-12 text-purple-400 animate-pulse mx-auto" />
                                <p className="mt-2">sabar adalah koentji ,ditunggu ya say😊</p>
                            </div>
                        )}
                        {error && (
                            <div className="text-center text-red-400 bg-red-900/20 p-4 rounded-lg">
                                <p className="font-semibold">Operasi Gagal</p>
                                <p className="text-sm">{error}</p>
                            </div>
                        )}
                        {generatedImage && (
                            <div className="w-full">
                               <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {generatedImage.map((src, index) => (
                                        <div key={index} className="space-y-2">
                                            <img
                                                src={src}
                                                alt={`Generated by AI ${index + 1}`}
                                                className="w-full h-auto object-contain rounded-lg shadow-lg"
                                            />
                                            <button
                                                onClick={() => handleDownload(src)}
                                                className="w-full flex items-center justify-center gap-2 bg-slate-700 hover:bg-slate-600 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
                                            >
                                                <DownloadIcon />
                                                Download
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                        {!isLoading && !error && !generatedImage && (
                            <div className="text-center text-slate-500">
                                <p>Your generated image will appear here.</p>
                            </div>
                        )}
                    </div>
                </div>
            </main>
            <footer className="text-center py-4">
                <p className="text-sm text-slate-500">
                    created by @adminrefygcd
                </p>
            </footer>
        </div>
    );
};

// --- Login Screen Component ---
interface LoginScreenProps {
    onLogin: (code: string) => boolean;
}

const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin }) => {
    const [inputCode, setInputCode] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (onLogin(inputCode)) {
            // Success, do nothing, App will re-render
        } else {
            setError('Kode akses salah, coba lagi.');
            setInputCode('');
        }
    };

    return (
        <div className="min-h-screen login-doodle-bg text-white font-sans flex flex-col items-center justify-center p-4">
            <div className="w-full max-w-sm text-center">
                <h1 className="text-4xl md:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500 mb-2">GCDSQUAD AI</h1>
                <p className="text-slate-400 mb-8">Masukkan Kode Akses untuk Melanjutkan</p>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <input
                        type="password"
                        value={inputCode}
                        onChange={(e) => {
                            setInputCode(e.target.value);
                            setError('');
                        }}
                        placeholder="Kode Akses"
                        className={`block w-full text-center bg-slate-800 border-gray-600 rounded-md shadow-sm focus:ring-purple-500 focus:border-purple-500 sm:text-lg p-3 transition-all ${error ? 'border-red-500 focus:border-red-500 focus:ring-red-500 shake-error' : 'border-gray-600'}`}
                        aria-label="Access Code"
                        autoFocus
                    />
                    <button
                        type="submit"
                        disabled={!inputCode}
                        className="w-full flex items-center justify-center bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-bold py-3 px-4 rounded-xl shadow-lg transition-transform transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Masuk
                    </button>
                    {error && <p className="text-red-400 text-sm pt-2">{error}</p>}
                </form>
            </div>
        </div>
    );
};

// --- Gatekeeper App Component ---
const App: React.FC = () => {
    const [isAuthenticated, setIsAuthenticated] = useState(false);

    useEffect(() => {
        const storedAuth = localStorage.getItem('gcdsquad_ai_authenticated');
        if (storedAuth === 'true') {
            setIsAuthenticated(true);
        }
    }, []);

    const handleLogin = (code: string): boolean => {
        if (code.trim().toLowerCase() === ACCESS_CODE) {
            localStorage.setItem('gcdsquad_ai_authenticated', 'true');
            setIsAuthenticated(true);
            return true;
        }
        return false;
    };

    return isAuthenticated ? <MainApp /> : <LoginScreen onLogin={handleLogin} />;
};

export default App;
