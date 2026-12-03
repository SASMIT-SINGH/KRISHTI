import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  Camera,
  CheckCircle2,
  Droplet,
  Home,
  Images,
  Leaf,
  LifeBuoy,
  Loader2,
  MoveHorizontal,
  RefreshCw,
  RotateCcw,
  ScanLine,
  Sparkles,
  Sprout,
  Upload,
} from 'lucide-react';
import { TRANSLATIONS } from './data/translations';
import { predictCropDisease } from './api/predict';
import { createDemoLeafFile } from './utils/demoLeaf';
import { ConfidenceBar } from './components/ConfidenceBar';
import { KvkModal } from './components/KvkModal';
import { CameraModal } from './components/CameraModal';
import { KrishtiMark } from './components/KrishtiLogo';
import { HomePage } from './pages/HomePage';
import { GuidePage } from './pages/GuidePage';
import { HelpPage } from './pages/HelpPage';

export default function App() {
  const [lang, setLang] = useState('en');
  // activeTab: 'home' | 'scan' | 'guide' | 'help'
  const [activeTab, setActiveTab] = useState('home');
  // screenMode inside Scan tab: 'upload' | 'scanning' | 'confident' | 'inconclusive' | 'error'
  const [screenMode, setScreenMode] = useState('upload');
  const [photos, setPhotos] = useState([]);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [selectedCrop, setSelectedCrop] = useState('');
  const [predictions, setPredictions] = useState([]);
  const [adviceItems, setAdviceItems] = useState([]);
  const [cropDetected, setCropDetected] = useState(null);
  const [photoCount, setPhotoCount] = useState(0);
  const [followupQuestion, setFollowupQuestion] = useState(null);
  const [selectedFollowup, setSelectedFollowup] = useState(null);
  const [helpline, setHelpline] = useState('1800-180-1551');
  const [scanHistory, setScanHistory] = useState([]);
  const [isScanning, setIsScanning] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isKvkOpen, setIsKvkOpen] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [uploadIntent, setUploadIntent] = useState('replace'); // 'replace' | 'append'

  const fileInputRef = useRef(null);
  const requestSeqRef = useRef(0);
  const objectUrlsRef = useRef([]);

  const t = TRANSLATIONS[lang];
  const activePhoto = photos[activePhotoIndex] || photos[0] || null;

  useEffect(() => {
    return () => {
      objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const triggerFilePicker = (intent) => {
    setUploadIntent(intent);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const triggerCamera = (intent) => {
    setUploadIntent(intent);
    setIsCameraOpen(true);
  };

  const recordHistory = (nextPhotos, data) => {
    setScanHistory((prev) => [
      {
        id: `scan-${Date.now()}`,
        photos: nextPhotos,
        predictions: data.predictions || [],
        advice: data.advice || [],
        cropDetected: data.crop_detected || null,
        photoCount: data.photo_count ?? nextPhotos.length,
        status: data.status || 'inconclusive',
        followupQuestion: data.followup_question || null,
        helpline: data.helpline || '1800-180-1551',
      },
      ...prev.slice(0, 4),
    ]);
  };

  const runPrediction = async (nextPhotos, cropOverride = selectedCrop) => {
    const filesToSend = nextPhotos.map((p) => p.file).filter(Boolean);
    if (filesToSend.length === 0) return;

    const seq = ++requestSeqRef.current;
    setActiveTab('scan');
    setScreenMode('scanning');
    setIsScanning(true);
    setApiError(null);
    setSelectedFollowup(null);
    setPredictions([]);
    setAdviceItems([]);
    setCropDetected(null);
    setFollowupQuestion(null);

    try {
      const data = await predictCropDisease(filesToSend, cropOverride);
      if (seq !== requestSeqRef.current) return;

      const nextStatus = data.status === 'confident' ? 'confident' : 'inconclusive';
      setPredictions(Array.isArray(data.predictions) ? data.predictions : []);
      setAdviceItems(Array.isArray(data.advice) ? data.advice : []);
      setCropDetected(data.crop_detected || null);
      setPhotoCount(data.photo_count ?? filesToSend.length);
      setFollowupQuestion(data.followup_question || null);
      if (data.helpline) {
        setHelpline(data.helpline);
      }
      setScreenMode(nextStatus);
      setIsScanning(false);

      recordHistory(nextPhotos, data);
    } catch (err) {
      if (seq !== requestSeqRef.current) return;
      setApiError(err?.message || 'Unable to connect to the prediction server.');
      setScreenMode('error');
      setIsScanning(false);
    }
  };

  const handleSelectedFiles = (fileList, intent = uploadIntent) => {
    const imageFiles = Array.from(fileList || []).filter(
      (f) => f && f.type && f.type.startsWith('image/')
    );
    if (imageFiles.length === 0) return;

    const newPhotos = imageFiles.map((file) => {
      const objectUrl = URL.createObjectURL(file);
      objectUrlsRef.current.push(objectUrl);
      return {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        url: objectUrl,
        name: file.name,
        isBlob: true,
        file,
      };
    });

    const existingRealPhotos =
      intent === 'append' ? photos.filter((p) => p.file) : [];
    const updated = [...existingRealPhotos, ...newPhotos];

    setPhotos(updated);
    setActivePhotoIndex(updated.length - 1);
    runPrediction(updated, selectedCrop);
  };

  const handleSelectedFile = (file, intent = uploadIntent) => {
    if (!file) return;
    handleSelectedFiles([file], intent);
  };

  const onFileInputChange = (e) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleSelectedFiles(files, uploadIntent);
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const files = e.dataTransfer?.files;
    if (files && files.length > 0) {
      handleSelectedFiles(files, 'replace');
    }
  };

  const onDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const onDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleTryDemoLeaf = async () => {
    try {
      const demoFile = await createDemoLeafFile('primary');
      handleSelectedFiles([demoFile], 'replace');
    } catch (err) {
      setActiveTab('scan');
      setApiError(err?.message || 'Failed to prepare demo leaf image.');
      setScreenMode('error');
    }
  };

  const handleCropChange = (nextCrop) => {
    setSelectedCrop(nextCrop);
    if (
      screenMode !== 'upload' &&
      !isScanning &&
      photos.some((p) => p.file)
    ) {
      runPrediction(photos, nextCrop);
    }
  };

  const handleStartNewScan = () => {
    setActiveTab('scan');
    setScreenMode('upload');
    setApiError(null);
  };

  const handleSelectHistoryItem = (entry) => {
    setPhotos(entry.photos);
    setActivePhotoIndex(0);
    setPredictions(entry.predictions || []);
    setAdviceItems(entry.advice || []);
    setCropDetected(entry.cropDetected || null);
    setPhotoCount(entry.photoCount ?? entry.photos.length);
    setFollowupQuestion(entry.followupQuestion || null);
    setSelectedFollowup(null);
    if (entry.helpline) setHelpline(entry.helpline);
    setApiError(null);
    setIsScanning(false);
    setScreenMode(entry.status === 'confident' ? 'confident' : 'inconclusive');
    setActiveTab('scan');
  };

  const renderAdviceIcon = (key) => {
    const iconProps = {
      className: 'h-5 w-5 text-[#5D5340] shrink-0',
      strokeWidth: 2.1,
    };
    if (key === 'leaf' || key === 'remove') return <Leaf {...iconProps} />;
    if (key === 'spacing') return <MoveHorizontal {...iconProps} />;
    return <Droplet {...iconProps} />;
  };

  const navItems = [
    { id: 'home', label: t.nav.home, Icon: Home },
    { id: 'scan', label: t.nav.scan, Icon: ScanLine },
    { id: 'guide', label: t.nav.guide, Icon: BookOpen },
    { id: 'help', label: t.nav.help, Icon: LifeBuoy },
  ];

  const cropDetectedText = cropDetected
    ? lang === 'hi'
      ? cropDetected.hi || cropDetected.en
      : cropDetected.en || cropDetected.hi
    : '';

  const effectivePhotoCount = photoCount || photos.length;

  return (
    <div className="relative min-h-screen bg-[#EDE8DC] overflow-x-hidden flex flex-col items-center justify-start px-2 py-4 sm:py-6">
      {/* Subtle Ambient Blurred Green & Berry Glow Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-24 -left-24 h-96 w-96 rounded-full bg-[#2B7A54]/20 blur-3xl" />
        <div className="absolute top-1/3 -right-24 h-80 w-80 rounded-full bg-[#911F56]/12 blur-3xl" />
        <div className="absolute -bottom-24 left-1/3 h-80 w-80 rounded-full bg-[#1E513B]/15 blur-3xl" />
      </div>

      {/* Centered Mobile Device Frame */}
      <main className="relative z-10 w-full max-w-[420px] mx-auto min-h-[860px] rounded-[42px] border-[7px] border-[#15231C] bg-gradient-to-b from-[#16422E] via-[#1E513B] to-[#123524] shadow-[0_28px_70px_-15px_rgba(12,38,26,0.55)] flex flex-col justify-between px-4 pt-5 pb-4 overflow-hidden">
        {/* Subtle Radial Top Light Highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(circle at 50% 0%, rgba(74,168,118,0.22), transparent 70%)',
          }}
        />

        {/* Hidden real working file input for camera/gallery */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          capture="environment"
          onChange={onFileInputChange}
          className="hidden"
          aria-label={t.uploadLeafPhoto}
        />

        <div className="relative z-10 flex-1 flex flex-col">
          {/* Persistent Header with Krishti Eye-Sprout Mark & Frosted-Glass Language Switcher */}
          <header className="flex items-center justify-between px-0.5 pb-4">
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="flex items-center gap-2 text-left group"
            >
              <div className="flex h-9 w-11 items-center justify-center rounded-xl bg-white/10 backdrop-blur-md border border-white/20 shadow-[inset_0_1px_1px_rgba(255,255,255,0.22),0_4px_10px_rgba(0,0,0,0.18)] group-hover:bg-white/15 transition-colors">
                <KrishtiMark className="w-8 h-5" />
              </div>
              <h1 className="text-[22px] font-extrabold tracking-tight text-[#F7F2E2] drop-shadow-[0_1px_2px_rgba(0,0,0,0.25)]">
                krishti
              </h1>
            </button>

            {/* Frosted-Glass Pill Language Toggle (English | हिन्दी) */}
            <nav
              aria-label="Language switcher"
              className="flex items-center gap-0.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 p-1 shadow-[inset_0_1px_3px_rgba(0,0,0,0.2)] text-xs"
            >
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`rounded-full px-2.5 py-1 transition-all ${
                  lang === 'en'
                    ? 'bg-white/20 text-white font-bold shadow-[0_2px_6px_rgba(0,0,0,0.15),inset_0_1px_0_rgba(255,255,255,0.3)]'
                    : 'text-white/65 hover:text-white/90 font-medium'
                }`}
                aria-pressed={lang === 'en'}
              >
                English
              </button>
              <span className="text-white/30 select-none text-[10px]">|</span>
              <button
                type="button"
                onClick={() => setLang('hi')}
                className={`rounded-full px-2.5 py-1 transition-all ${
                  lang === 'hi'
                    ? 'bg-white/20 text-white font-bold shadow-[0_2px_6px_rgba(0,0,0,0.15),inset_0_1px_0_rgba(255,255,255,0.3)]'
                    : 'text-white/65 hover:text-white/90 font-medium'
                }`}
                aria-pressed={lang === 'hi'}
              >
                हिन्दी
              </button>
            </nav>
          </header>

          {/* Active Page Content */}
          <div className="flex-1 pb-4">
            {activeTab === 'home' && (
              <HomePage
                t={t}
                lang={lang}
                history={scanHistory}
                onStartScan={handleStartNewScan}
                onOpenSample={handleTryDemoLeaf}
                onSelectHistoryItem={handleSelectHistoryItem}
              />
            )}

            {activeTab === 'guide' && (
              <GuidePage t={t} onStartScan={handleStartNewScan} />
            )}

            {activeTab === 'help' && <HelpPage t={t} helpline={helpline} />}

            {activeTab === 'scan' && (
              <div className="flex flex-col justify-between h-full">
                {screenMode === 'upload' ? (
                  /* Upload / Drag-and-Drop Entry Card */
                  <section className="rounded-[26px] bg-gradient-to-b from-[#FCFBF7] to-[#F3EFE4] border border-white/85 shadow-[0_14px_30px_-8px_rgba(7,25,17,0.45),0_2px_6px_rgba(0,0,0,0.08)] p-4">
                    {/* Optional Crop Selector */}
                    <div className="mb-3">
                      <label
                        htmlFor="crop-select-upload"
                        className="block text-[11px] font-bold uppercase tracking-wide text-stone-600 mb-1"
                      >
                        {t.cropLabel}
                      </label>
                      <select
                        id="crop-select-upload"
                        value={selectedCrop}
                        onChange={(e) => handleCropChange(e.target.value)}
                        className="w-full rounded-xl bg-white border border-stone-300/90 px-3 py-2 text-xs font-semibold text-stone-800 shadow-[inset_0_1px_2px_rgba(0,0,0,0.04)] focus:outline-none focus:ring-2 focus:ring-[#266847]/40"
                      >
                        <option value="">{t.cropAuto}</option>
                        {t.cropOptions.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div
                      onClick={() => triggerFilePicker('replace')}
                      onDrop={onDrop}
                      onDragOver={onDragOver}
                      onDragLeave={onDragLeave}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          triggerFilePicker('replace');
                        }
                      }}
                      className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 py-10 text-center cursor-pointer transition-all ${
                        isDragging
                          ? 'border-[#266847] bg-[#DDE5DF]/70 scale-[0.99]'
                          : 'border-stone-300/90 bg-white/60 shadow-[inset_0_2px_6px_rgba(0,0,0,0.04)] hover:border-[#266847]/60 hover:bg-white/85'
                      }`}
                    >
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-b from-[#266847] to-[#1A4732] text-white shadow-[0_10px_20px_-4px_rgba(22,66,46,0.4),inset_0_1px_1px_rgba(255,255,255,0.28)]">
                        <Camera className="h-7 w-7" />
                      </div>
                      <p className="mt-4 text-base font-bold text-stone-900">
                        {isDragging ? t.dropActive : t.dropZoneTitle}
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-stone-600 max-w-[250px]">
                        {t.dropZoneSubtitle}
                      </p>

                      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            triggerCamera('replace');
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-[#2D7A54] to-[#1F593D] px-4 py-1.5 text-xs font-semibold text-white shadow-[0_4px_10px_rgba(31,89,61,0.3),inset_0_1px_0_rgba(255,255,255,0.25)] hover:brightness-105 active:translate-y-[0.5px] transition-all"
                        >
                          <Camera className="h-3.5 w-3.5" />
                          {t.useCamera}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleTryDemoLeaf();
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-white to-[#EFECE3] border border-stone-300/90 px-4 py-1.5 text-xs font-semibold text-stone-700 shadow-[0_2px_6px_rgba(0,0,0,0.07),inset_0_1px_0_rgba(255,255,255,0.9)] hover:shadow-md active:translate-y-[0.5px] transition-all"
                        >
                          <Sparkles className="h-3.5 w-3.5 text-[#266847]" />
                          {t.tryDemoLeaf}
                        </button>
                      </div>
                    </div>
                    <div className="mt-3 text-center">
                      <a
                        href="mailto:kristi.helpmail@gmail.com?subject=Crop%20Leaf%20Check&body=Please%20attach%20a%20clear%20photo%20of%20your%20crop%20leaf."
                        className="text-sm underline text-green-700"
                      >
                        Low internet? Email a leaf photo to kristi.helpmail@gmail.com / कम इंटरनेट? पत्ती की फोटो ईमेल करें
                      </a>
                    </div>
                  </section>
                ) : (
                  <div className="space-y-4">
                    {/* CARD 1: Leaf Preview + Multi-Photo + Loading / Error / Probable Diseases / Inconclusive */}
                    <section className="rounded-[26px] bg-gradient-to-b from-[#FCFBF7] to-[#F3EFE4] border border-white/85 shadow-[0_14px_30px_-8px_rgba(7,25,17,0.45),0_2px_6px_rgba(0,0,0,0.08)] p-4">
                      {/* Leaf Image Preview + Drag & Drop Zone + Scanning Animation */}
                      <div
                        onDrop={onDrop}
                        onDragOver={onDragOver}
                        onDragLeave={onDragLeave}
                        onClick={() => triggerFilePicker('replace')}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            triggerFilePicker('replace');
                          }
                        }}
                        title={t.dropZoneSubtitle}
                        className={`relative overflow-hidden rounded-2xl cursor-pointer group shadow-[0_10px_22px_-6px_rgba(10,30,20,0.32)] ring-1 ring-black/10 ${
                          isDragging ? 'ring-4 ring-[#266847]' : ''
                        }`}
                      >
                        {activePhoto && (
                          <img
                            src={activePhoto.url}
                            alt="Uploaded crop leaf"
                            className="rounded-2xl object-cover w-full h-44 block transition-transform duration-300 group-hover:scale-[1.02]"
                          />
                        )}

                        {/* Subtle inner vignette for depth */}
                        <div className="pointer-events-none absolute inset-0 rounded-2xl shadow-[inset_0_0_20px_rgba(0,0,0,0.18)]" />

                        {/* Drag over overlay */}
                        {isDragging && (
                          <div className="absolute inset-0 bg-[#1E513B]/80 backdrop-blur-[2px] flex flex-col items-center justify-center text-white">
                            <Upload className="h-8 w-8 mb-1.5" />
                            <span className="text-sm font-bold">
                              {t.dropActive}
                            </span>
                          </div>
                        )}

                        {/* Live API Scanning / Analyzing Overlay */}
                        {isScanning && (
                          <div className="absolute inset-0 bg-[#0E241A]/75 backdrop-blur-[2px] flex flex-col items-center justify-center text-white px-3 text-center">
                            <div className="absolute inset-x-0 top-0 h-1 bg-emerald-300 shadow-[0_0_18px_5px_rgba(110,231,183,0.95)] animate-scanline" />
                            <div className="flex items-center gap-2 rounded-full bg-[#1E513B]/90 px-4 py-1.5 border border-emerald-300/40 shadow-lg">
                              <Loader2 className="h-4 w-4 text-emerald-300 animate-spin" />
                              <span className="text-xs font-bold tracking-wide">
                                {t.scanningTitle}
                              </span>
                            </div>
                            <p className="mt-2 text-[11px] text-emerald-100/90">
                              {t.scanningSubtitle}
                            </p>
                          </div>
                        )}

                        {/* Multi-Photo Analyzed Badge & Thumbnail Switcher */}
                        {!isScanning && photos.length > 0 && (
                          <div
                            className="absolute inset-x-2.5 bottom-2.5 flex items-center justify-between gap-2"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {effectivePhotoCount > 1 ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md border border-white/15 shadow-md">
                                <Images className="h-3 w-3 text-emerald-300" />
                                {t.photosAnalyzed(effectivePhotoCount)}
                              </span>
                            ) : (
                              <span />
                            )}
                            {photos.length > 1 && (
                              <div className="flex items-center gap-1.5">
                                {photos.map((photo, idx) => (
                                  <button
                                    key={photo.id}
                                    type="button"
                                    onClick={() => setActivePhotoIndex(idx)}
                                    aria-label={`Photo ${idx + 1}`}
                                    className={`h-8 w-8 overflow-hidden rounded-lg border-2 transition-all ${
                                      idx === activePhotoIndex
                                        ? 'border-white scale-105 shadow-md'
                                        : 'border-white/50 opacity-80 hover:opacity-100'
                                    }`}
                                  >
                                    <img
                                      src={photo.url}
                                      alt=""
                                      className="h-full w-full object-cover"
                                    />
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Centered "Add another photo", "Use Camera", & Optional Crop Selector */}
                      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => triggerFilePicker('append')}
                          disabled={isScanning}
                          className="rounded-full bg-gradient-to-b from-white to-[#EFECE3] border border-stone-300/90 text-stone-700 px-3.5 py-1 text-xs font-medium shadow-[0_2px_6px_rgba(0,0,0,0.06),inset_0_1px_0_rgba(255,255,255,0.9)] hover:shadow-md active:translate-y-[0.5px] transition-all disabled:opacity-50"
                        >
                          {t.addAnotherPhoto}
                        </button>
                        <button
                          type="button"
                          onClick={() => triggerCamera('append')}
                          disabled={isScanning}
                          className="inline-flex items-center gap-1 rounded-full bg-gradient-to-b from-[#2D7A54] to-[#1F593D] text-white px-3.5 py-1 text-xs font-semibold shadow-[0_3px_8px_rgba(31,89,61,0.28),inset_0_1px_0_rgba(255,255,255,0.22)] hover:brightness-105 active:translate-y-[0.5px] transition-all disabled:opacity-50"
                        >
                          <Camera className="h-3 w-3" />
                          {t.useCamera}
                        </button>
                        <select
                          aria-label={t.cropLabel}
                          value={selectedCrop}
                          disabled={isScanning}
                          onChange={(e) => handleCropChange(e.target.value)}
                          className="rounded-full bg-white border border-stone-300/90 px-3 py-1 text-xs font-medium text-stone-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#266847]/40 disabled:opacity-50"
                        >
                          <option value="">{t.cropAuto}</option>
                          {t.cropOptions.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <hr className="my-3 border-stone-300/60" />

                      {isScanning ? (
                        <div className="flex flex-col items-center justify-center py-6 text-center">
                          <ScanLine className="h-6 w-6 text-[#266847] animate-pulse mb-2" />
                          <p className="text-sm font-bold text-stone-900">
                            {t.scanningTitle}
                          </p>
                          <p className="mt-1 text-xs text-stone-600">
                            {t.scanningSubtitle}
                          </p>
                        </div>
                      ) : screenMode === 'error' || apiError ? (
                        <div
                          role="alert"
                          className="rounded-2xl bg-gradient-to-b from-rose-50 to-rose-100/70 border border-rose-300 p-3.5 shadow-inner"
                        >
                          <div className="flex items-start gap-2.5">
                            <AlertCircle className="h-5 w-5 text-rose-700 shrink-0 mt-0.5" />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-bold uppercase tracking-wide text-rose-800">
                                {t.errorTitle}
                              </p>
                              <p className="mt-1 text-xs font-medium text-rose-900 break-words leading-relaxed">
                                {apiError}
                              </p>
                              <div className="mt-3 flex flex-wrap gap-2">
                                {photos.some((p) => p.file) && (
                                  <button
                                    type="button"
                                    onClick={() => runPrediction(photos, selectedCrop)}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-[#2D7A54] to-[#1F593D] px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:brightness-105 transition-all"
                                  >
                                    <RefreshCw className="h-3.5 w-3.5" />
                                    {t.retryScan}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={handleStartNewScan}
                                  className="inline-flex items-center gap-1.5 rounded-full bg-white border border-stone-300 px-3.5 py-1.5 text-xs font-semibold text-stone-700 shadow-sm hover:bg-stone-50 transition-all"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                  {t.chooseAnotherPhoto}
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : screenMode === 'inconclusive' ? (
                        /* State 2: Inconclusive Warning Banner + Top Low-Confidence Readings */
                        <div className="space-y-3">
                          {cropDetectedText && (
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#E7EFE9] border border-[#266847]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#1E513B]">
                                <Sprout className="h-3 w-3" />
                                {t.cropDetectedLabel}: {cropDetectedText}
                              </span>
                              <span className="text-[11px] font-medium text-stone-500">
                                {t.photosAnalyzed(effectivePhotoCount)}
                              </span>
                            </div>
                          )}

                          <div className="rounded-2xl bg-gradient-to-b from-amber-50 to-amber-100/60 border border-amber-200/90 p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]">
                            <div className="flex items-start gap-2.5">
                              <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
                              <div className="flex-1">
                                <p className="text-xs font-bold uppercase tracking-wide text-amber-800">
                                  {t.inconclusiveTitle}
                                </p>
                                <p className="mt-1 text-sm font-semibold text-stone-800 leading-snug">
                                  {t.inconclusiveMessage}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => triggerFilePicker('append')}
                                  className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-[#2D7A54] to-[#1F593D] px-4 py-1.5 text-xs font-semibold text-white shadow-[0_4px_10px_rgba(31,89,61,0.3),inset_0_1px_0_rgba(255,255,255,0.25)] hover:brightness-105 active:translate-y-[0.5px] transition-all"
                                >
                                  <Camera className="h-3.5 w-3.5" />
                                  {t.addPhoto}
                                </button>
                              </div>
                            </div>
                          </div>

                          {predictions.length > 0 && (
                            <div className="space-y-1.5">
                              {predictions.map((item, idx) => {
                                const label =
                                  lang === 'hi'
                                    ? item.name_hi || item.name_en || item.id
                                    : item.name_en || item.name_hi || item.id;
                                return (
                                  <ConfidenceBar
                                    key={`${item.id}-${idx}`}
                                    label={label}
                                    confidence={item.confidence}
                                  />
                                );
                              })}
                            </div>
                          )}
                        </div>
                      ) : (
                        /* State 1: Confident Diagnosis - Probable Diseases & Dimensional Confidence Bars */
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <h2 className="text-lg font-bold text-stone-900">
                              {t.probableDiseases}
                            </h2>
                            {cropDetectedText && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#E7EFE9] border border-[#266847]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#1E513B]">
                                <Sprout className="h-3 w-3" />
                                {cropDetectedText}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <p className="text-xs text-stone-600">
                              {t.confidence}
                            </p>
                            {effectivePhotoCount > 1 && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#266847]">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                {t.multiPhotoBoosted}
                              </span>
                            )}
                          </div>

                          <div className="space-y-2">
                            {predictions.map((item, idx) => {
                              const label =
                                lang === 'hi'
                                  ? item.name_hi || item.name_en || item.id
                                  : item.name_en || item.name_hi || item.id;
                              return (
                                <ConfidenceBar
                                  key={`${item.id}-${idx}`}
                                  label={label}
                                  confidence={item.confidence}
                                />
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </section>

                    {/* CARD 2: Follow-Up Symptom Q&A (Inconclusive) */}
                    {!isScanning &&
                      screenMode === 'inconclusive' &&
                      followupQuestion && (
                        <section className="rounded-[26px] bg-gradient-to-b from-[#FCFBF7] to-[#F3EFE4] border border-white/85 shadow-[0_14px_30px_-8px_rgba(7,25,17,0.45),0_2px_6px_rgba(0,0,0,0.08)] p-4">
                          <p className="text-xs font-semibold uppercase tracking-wide text-[#5D5340]">
                            {t.symptomPromptTitle}
                          </p>
                          <h2 className="mt-1 text-base font-bold text-stone-900 leading-snug">
                            {lang === 'hi'
                              ? followupQuestion.question_hi ||
                                followupQuestion.question_en
                              : followupQuestion.question_en ||
                                followupQuestion.question_hi}
                          </h2>

                          <div className="mt-3 flex flex-wrap gap-2">
                            {(followupQuestion.options || []).map((opt) => {
                              const optLabel =
                                lang === 'hi'
                                  ? opt.label_hi || opt.label_en
                                  : opt.label_en || opt.label_hi;
                              const isSelected =
                                selectedFollowup?.value === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() => setSelectedFollowup(opt)}
                                  className={`rounded-full border py-2 px-3.5 text-xs font-bold shadow-sm transition-all ${
                                    isSelected
                                      ? 'bg-gradient-to-b from-[#2D7A54] to-[#1F593D] text-white border-[#1E513B]'
                                      : 'bg-gradient-to-b from-white to-[#F2EFE7] border-stone-300/90 text-stone-800 hover:border-[#266847]'
                                  }`}
                                >
                                  {optLabel}
                                </button>
                              );
                            })}
                          </div>

                          {selectedFollowup && (
                            <p className="mt-3 rounded-xl bg-[#EAF2EC] border border-[#266847]/20 p-2.5 text-xs font-medium text-[#1E513B] leading-relaxed">
                              {t.followupRecorded(
                                lang === 'hi'
                                  ? selectedFollowup.label_hi ||
                                      selectedFollowup.label_en
                                  : selectedFollowup.label_en ||
                                      selectedFollowup.label_hi
                              )}
                            </p>
                          )}
                        </section>
                      )}

                    {/* CARD 3: "What you can do" (Backend Advice for Confident & Inconclusive) */}
                    {!isScanning &&
                      (screenMode === 'confident' ||
                        screenMode === 'inconclusive') &&
                      adviceItems.length > 0 && (
                        <section className="rounded-[26px] bg-gradient-to-b from-[#FCFBF7] to-[#F3EFE4] border border-white/85 shadow-[0_14px_30px_-8px_rgba(7,25,17,0.45),0_2px_6px_rgba(0,0,0,0.08)] p-4">
                          <h2 className="text-lg font-bold text-stone-900 mb-2.5">
                            {t.whatYouCanDo}
                          </h2>
                          <ul className="space-y-3">
                            {adviceItems.map((item, idx) => {
                              const title =
                                lang === 'hi'
                                  ? item.title_hi || item.title_en
                                  : item.title_en || item.title_hi;
                              const detail =
                                lang === 'hi'
                                  ? item.detail_hi || item.detail_en
                                  : item.detail_en || item.detail_hi;
                              return (
                                <li
                                  key={`${item.icon || 'advice'}-${idx}`}
                                  className="flex items-start gap-3"
                                >
                                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-[#F2EEE2] to-[#E2DCCB] border border-stone-300/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_2px_5px_rgba(0,0,0,0.05)]">
                                    {renderAdviceIcon(item.icon)}
                                  </span>
                                  <div className="min-w-0">
                                    <p className="text-sm font-bold text-stone-900 leading-snug">
                                      {title}
                                    </p>
                                    {detail && (
                                      <p className="mt-0.5 text-xs text-stone-700 leading-relaxed">
                                        {detail}
                                      </p>
                                    )}
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                        </section>
                      )}
                  </div>
                )}

                {/* Scan-page KVK helper & Primary Magenta CTA */}
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => setIsKvkOpen(true)}
                    className="w-full text-xs text-white/85 hover:text-white underline decoration-white/35 underline-offset-4 text-center my-2.5 transition-colors"
                  >
                    {t.kvkHelper} ({helpline})
                  </button>

                  {screenMode === 'upload' ? (
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => triggerFilePicker('replace')}
                        className="w-full rounded-full bg-gradient-to-b from-[#A32461] to-[#83194C] hover:from-[#B1296B] hover:to-[#911F56] active:translate-y-[1px] text-white font-bold py-3.5 text-base shadow-[0_10px_24px_-4px_rgba(145,31,86,0.55),inset_0_1px_1px_rgba(255,255,255,0.3)] border border-[#B83272]/40 transition-all"
                      >
                        {t.uploadLeafPhoto}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => triggerFilePicker('replace')}
                      disabled={isScanning}
                      className="w-full rounded-full bg-gradient-to-b from-[#A32461] to-[#83194C] hover:from-[#B1296B] hover:to-[#911F56] active:translate-y-[1px] text-white font-bold py-3.5 text-base shadow-[0_10px_24px_-4px_rgba(145,31,86,0.55),inset_0_1px_1px_rgba(255,255,255,0.3)] border border-[#B83272]/40 transition-all disabled:opacity-60"
                    >
                      {t.checkAnotherLeaf}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Frosted-Glass Bottom Tab Bar */}
        <nav
          aria-label="Primary navigation"
          className="relative z-10 mt-2 grid grid-cols-4 gap-1 rounded-[24px] bg-[#0D261A]/85 backdrop-blur-md border border-white/15 p-1.5 shadow-[0_12px_28px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.12)]"
        >
          {navItems.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-[18px] py-2 transition-all ${
                  isActive
                    ? 'bg-gradient-to-b from-[#2A724E] to-[#1E513B] text-white shadow-[0_4px_12px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.22)] border border-white/15'
                    : 'text-white/60 hover:text-white/90 hover:bg-white/5'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon className="h-4 w-4" strokeWidth={isActive ? 2.3 : 1.9} />
                <span className="text-[10px] font-semibold tracking-wide">
                  {label}
                </span>
              </button>
            );
          })}
        </nav>
      </main>

      {/* Krishi Vigyan Kendra / Kisan Call Centre Helpline Modal */}
      <KvkModal
        isOpen={isKvkOpen}
        onClose={() => setIsKvkOpen(false)}
        t={t}
        helpline={helpline}
      />

      {/* Live Camera Capture Modal */}
      <CameraModal
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onCapture={(file) => {
          setIsCameraOpen(false);
          handleSelectedFile(file, uploadIntent);
        }}
        onFallbackGallery={() => triggerFilePicker(uploadIntent)}
        t={t}
      />
    </div>
  );
}
