import { Hero } from "@/components/landing/hero";
import { IntakeExample } from "@/components/landing/intake-example";
import { Levers } from "@/components/landing/levers";
import { Method } from "@/components/landing/method";
import { Questions } from "@/components/landing/questions";
import { TokenMeter } from "@/components/landing/token-meter";

export default function HomePage() {
  return (
    <>
      <Hero />
      <TokenMeter />
      <IntakeExample />
      <Levers />
      <Method />
      <Questions />
    </>
  );
}
