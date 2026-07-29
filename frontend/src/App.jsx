import { useState } from 'react';
import Header from './components/Header.jsx';
import ProfileSetup from './components/ProfileSetup.jsx';
import PhotoCapture from './components/PhotoCapture.jsx';
import ScanningOverlay from './components/ScanningOverlay.jsx';
import ResultsView from './components/ResultsView.jsx';
import VoiceAssistant from './components/VoiceAssistant.jsx';
import { scanMenu } from './api/menumindApi.js';

const STEPS = {
  PROFILE: 'profile',
  CAPTURE: 'capture',
  SCANNING: 'scanning',
  RESULTS: 'results',
};

function App() {
  const [step, setStep] = useState(STEPS.PROFILE);
  const [profile, setProfile] = useState(null);
  const [dishes, setDishes] = useState([]);
  const [scanError, setScanError] = useState(null);

  const handleProfileComplete = (newProfile) => {
    setProfile(newProfile);
    setStep(STEPS.CAPTURE);
  };

  const handleCapture = async (imageFile) => {
    setStep(STEPS.SCANNING);
    setScanError(null);
    try {
      const { dishes: results } = await scanMenu(imageFile, profile);
      setDishes(results ?? []);
      setStep(STEPS.RESULTS);
    } catch (err) {
      setScanError('Something went wrong reading that menu. Try another photo.');
      setStep(STEPS.CAPTURE);
    }
  };

  const handleRescan = () => {
    setDishes([]);
    setScanError(null);
    setStep(STEPS.CAPTURE);
  };

  // Return to Step 02 (re-take/re-upload the same menu) without losing the
  // current profile or clearing dishes — just moves the step back.
  const handleBackToCapture = () => {
    setScanError(null);
    setStep(STEPS.CAPTURE);
  };

  // Return to Step 01 (edit diet/allergens/language). ProfileSetup receives
  // the existing profile so the form re-opens pre-filled instead of blank.
  const handleBackToProfile = () => {
    setStep(STEPS.PROFILE);
  };

  const showHeader = step !== STEPS.SCANNING;

  return (
    <div className="min-h-screen bg-slate-950">
      {showHeader && <Header />}

      {step === STEPS.PROFILE && (
        <ProfileSetup onComplete={handleProfileComplete} initialProfile={profile} />
      )}

      {step === STEPS.CAPTURE && (
        <>
          {scanError && (
            <p className="max-w-lg mx-auto px-5 -mt-4 mb-2 text-[13.5px] text-rose-300">
              {scanError}
            </p>
          )}
          <PhotoCapture onCapture={handleCapture} onBack={handleBackToProfile} />
        </>
      )}

      {step === STEPS.SCANNING && <ScanningOverlay />}

      {step === STEPS.RESULTS && (
        <ResultsView
          profile={profile}
          dishes={dishes}
          onRescan={handleRescan}
          onBackToCapture={handleBackToCapture}
          onBackToProfile={handleBackToProfile}
        />
      )}

      {step === STEPS.RESULTS && <VoiceAssistant profile={profile} dishes={dishes} />}
    </div>
  );
}

export default App;