import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";

const About = () => {
  const navigate = useNavigate();

  return (
    <main className="bg-background">

      {/* Hero Section */}
      <section className="border-b border-border py-10 sm:py-14">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">

          <div className="max-w-2xl">

            {/* Eyebrow */}
            <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-3">
              About ParkMitra
            </p>

            {/* Heading */}
            <h1 className="font-display text-3xl sm:text-[34px] font-semibold tracking-tight text-foreground leading-tight mb-6">
              Simplifying parking through community-powered spaces
            </h1>

            {/* Description */}
            <div className="space-y-4 text-[15px] sm:text-base text-muted-foreground leading-[1.7]">

              <p>
                ParkMitra is a peer-to-peer parking marketplace that
                connects travelers with local parking space owners.
              </p>

              <p>
                Our mission is to make parking more accessible,
                convenient, and stress-free while helping hosts monetize
                their unused parking spaces.
              </p>

              <p>
                We believe parking should be affordable, convenient,
                and community-driven — reducing traffic congestion and
                improving urban mobility for everyone.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Story Section */}
      <section className="border-b border-border bg-secondary/35 py-10 sm:py-14">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-start">

            {/* Left */}
            <div className="w-full">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-3">
                Our Vision
              </p>

              <h2 className="font-display text-2xl sm:text-[28px] font-semibold tracking-tight text-foreground leading-tight mb-5">
                Building the future of shared urban parking
              </h2>

              <div className="space-y-4 text-[15px] sm:text-base text-muted-foreground leading-[1.7]">

                <p>
                  Cities continue to struggle with parking shortages,
                  congestion, and wasted private parking capacity.
                </p>

                <p>
                  ParkMitra was created to bridge that gap by enabling
                  people to share unused parking spaces with travelers
                  who need them most.
                </p>

                <p>
                  By leveraging community participation and technology,
                  we aim to create a smarter and more efficient parking
                  ecosystem for modern cities.
                </p>
              </div>
            </div>

            {/* Right */}
            <div className="w-full rounded-card border border-border bg-card overflow-hidden divide-y divide-border">

              <div className="p-5 sm:p-6">
                <h3 className="font-display text-2xl font-semibold text-primary mb-1">
                  24/7
                </h3>

                <p className="text-sm sm:text-[15px] text-muted-foreground">
                  Parking access anytime
                </p>
              </div>

              <div className="p-5 sm:p-6">
                <h3 className="font-display text-2xl font-semibold text-primary mb-1">
                  Secure
                </h3>

                <p className="text-sm sm:text-[15px] text-muted-foreground">
                  Trusted booking experience
                </p>
              </div>

              <div className="p-5 sm:p-6">
                <h3 className="font-display text-2xl font-semibold text-primary mb-1">
                  Local
                </h3>

                <p className="text-sm sm:text-[15px] text-muted-foreground">
                  Community-powered spaces
                </p>
              </div>

              {/* Future Smart Parking featre */}
              {/* <div className="p-5 sm:p-6">
                <h3 className="font-display text-2xl font-semibold text-primary mb-1">
                  Smart
                </h3>

                <p className="text-sm sm:text-[15px] text-muted-foreground">
                  Modern parking solutions
                </p>
              </div> */}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">

          <div className="rounded-card border border-border bg-card p-8 sm:p-10 md:p-12 text-center max-w-3xl mx-auto">

            <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-3">
              Join ParkMitra
            </p>

            <h2 className="font-display text-2xl sm:text-[28px] font-semibold tracking-tight text-foreground leading-tight mb-4">
              Start finding and sharing parking spaces today
            </h2>

            <p className="text-[15px] sm:text-base text-muted-foreground leading-[1.7] max-w-xl mx-auto mb-7">
              Discover easier parking experiences while helping build
              more connected and efficient communities.
            </p>

            <Button
              className="min-h-[44px] px-7 rounded-control"
              onClick={() => navigate('/search')}
            >
              Explore Parking
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
};

export default About;