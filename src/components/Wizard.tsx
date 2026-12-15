"use client";

import { useState } from "react";
import { AnalysisStep } from "./AnalysisStep";
import { DoneStep } from "./DoneStep";
import { Header } from "./Header";
import { ReviewStep } from "./ReviewStep";
import { UploadStep } from "./UploadStep";

export function Wizard() {
  const [step, setStep] = useState(0);
  return (
    <>
      <Header step={step} />
      <main className="mx-auto max-w-6xl px-4 py-8">
        {step === 0 && <UploadStep onStart={() => setStep(1)} />}
        {step === 1 && <AnalysisStep onNext={() => setStep(2)} onCancel={() => setStep(0)} />}
        {step === 2 && <ReviewStep onNext={() => setStep(3)} />}
        {step === 3 && <DoneStep onBack={() => setStep(2)} onReset={() => setStep(0)} />}
      </main>
    </>
  );
}
