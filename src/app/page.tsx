import AboutUs from "./components/About";
import Features from "./components/Features";
import Footer from "./components/Footer";
import ContactForm from "./components/FormContact";
import Hero from "./components/Hero";
import LocationMap from "./components/Location";
import Navbar from "./components/Navbar";
import Testimonials from "./components/Testimonials";
import WhatsAppButton from "./components/Whatsapp";
import Membership from "./components/Membership";
import Reveal from "./components/Reveal";
import ScrollProgress from "./components/ScrollProgress";

export default function Home() {
  return (
    <main className="bg-neutral-950">
      <ScrollProgress />
      <Navbar />
      <Hero />
      <Reveal>
        <AboutUs />
      </Reveal>
      <Reveal>
        <Membership />
      </Reveal>
      <Features />
      <Reveal efecto="zoom">
        <ContactForm />
      </Reveal>
      <Testimonials />
      <Reveal>
        <LocationMap />
      </Reveal>
      <Footer />
      <WhatsAppButton />
    </main>
  );
}
