import Hero from "../sections/Hero";
import WhatWeTreat from "../sections/WhatWeTreat";
import Professionals from "../sections/Professionals";
import AboutUs from "../sections/AboutUs";
import HowToBook from "../sections/HowToBook";
import CTA from "../sections/CTA";
import Testimonials from "../sections/Testimonials";

export default function HomePage() {
  return (
    <>
      <section id="inicio">
        <Hero />
      </section>
      <section id="que-atendemos">
        <WhatWeTreat />
      </section>
      <section id="profesionales">
        <Professionals />
      </section>
      <section id="como-agendar">
        <HowToBook />
      </section>
      <section id="testimonios">
        <Testimonials />
      </section>
      <section id="cta">
        <CTA />
      </section>
    </>
  );
}
