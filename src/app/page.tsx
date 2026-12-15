import { Closing } from "@/components/landing/closing";
import { Hero } from "@/components/landing/hero";
import { IntakeExample } from "@/components/landing/intake-example";
import { Levers } from "@/components/landing/levers";
import { Questions } from "@/components/landing/questions";
import { ReportPreview } from "@/components/landing/report-preview";
import { TokenMeter } from "@/components/landing/token-meter";
import { Trust } from "@/components/landing/trust";

export default function HomePage() {
  return (
    <>
      <Hero />
      <TokenMeter />
      <IntakeExample />
      <ReportPreview />
      <Levers />
      <Trust />
      <Questions />
      <Closing />
    </>
  );
}
