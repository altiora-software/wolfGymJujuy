import { Dumbbell, Users2, Flame } from "lucide-react";
import Reveal from "./Reveal";

const Features: React.FC = () => {
  const features = [
    {
      icon: <Dumbbell className="w-12 h-12 text-red-600" />,
      title: "Equipamiento de alta gama",
      description:
        "Contamos con máquinas y pesas de última generación para que puedas entrenar de forma segura y eficiente.",
    },
    {
      icon: <Users2 className="w-12 h-12 text-red-600" />,
      title: "Entrenadores profesionales",
      description:
        "Nuestro equipo de coaches te acompaña con rutinas personalizadas y seguimiento de objetivos.",
    },
    {
      icon: <Flame className="w-12 h-12 text-red-600" />,
      title: "Un ambiente que motiva",
      description:
        "Rodeate de personas que buscan superarse todos los días. En Wolf Gym, nadie entrena solo.",
    },
  ];

  return (
    <section className="py-16 bg-[#1a1a1a] text-white">
      <div className="container mx-auto px-4">
        <Reveal>
          <h2 className="text-4xl text-center mb-12 font-extrabold text-red-600">
            ¿Por qué elegir Wolf Gym?
          </h2>
        </Reveal>
        <div className="flex flex-wrap justify-center gap-8">
          {features.map((feature, index) => (
            <Reveal key={index} delay={index * 150} className="max-w-xs">
            <div className="tarjeta-premium group h-full text-center p-8 rounded-2xl">
              <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-2xl bg-red-600/10 ring-1 ring-red-600/30 transition duration-500 group-hover:rotate-6 group-hover:scale-110 group-hover:bg-red-600/20">
                {feature.icon}
              </div>
              <h3 className="text-xl font-semibold mb-3 text-white">
                {feature.title}
              </h3>
              <p className="text-gray-300">{feature.description}</p>
            </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Features;
