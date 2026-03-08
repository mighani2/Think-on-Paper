import React, { memo } from 'react';
import {
  PenLineIcon,
  ShrinkIcon,
  RefreshCwIcon,
  LightbulbIcon,
  BrainIcon,
  SparklesIcon,
  ArrowRightIcon } from
'lucide-react';
interface LandingPageProps {
  onStart: () => void;
}
export function LandingPage({ onStart }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-primary/20">
      {/* Hero Section */}
      <section className="relative pt-24 pb-32 px-4 overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>
        <div className="absolute left-0 right-0 top-0 -z-10 m-auto h-[310px] w-[310px] rounded-full bg-primary/5 opacity-20 blur-[100px]"></div>

        <div className="container mx-auto max-w-5xl relative z-10 text-center">
          <div className="inline-flex items-center rounded-full border border-border bg-background/50 px-3 py-1 text-sm font-medium mb-8 backdrop-blur-sm">
            <SparklesIcon className="mr-2 h-4 w-4 text-primary" />A better way
            to learn and retain information
          </div>

          <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-6 text-balance">
            Think on Paper
          </h1>

          <p className="text-xl md:text-2xl text-muted-foreground max-w-2xl mx-auto mb-10 text-balance">
            Organize your thoughts. Deepen your understanding. A structured
            methodology to process complex information.
          </p>

          <button
            onClick={onStart}
            className="inline-flex items-center justify-center rounded-md text-base font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring bg-primary text-primary-foreground hover:bg-primary/90 h-12 px-8 py-3 shadow-lg hover:shadow-xl hover:-translate-y-0.5 duration-200 gap-2">

            Start Thinking
            <ArrowRightIcon className="w-5 h-5" />
          </button>
        </div>
      </section>

      {/* The Methodology */}
      <section className="py-24 bg-muted/30 px-4 border-y border-border">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
              The Three Principles
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Thinking on paper enhances learning by organizing thoughts and
              reducing confusion. Follow these three steps to transform your
              learning experience.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Principle 1 */}
            <div className="bg-card border border-border rounded-2xl p-8 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-6">
                <PenLineIcon className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-bold mb-3">1. Make it Wrong</h3>
              <p className="text-muted-foreground">
                Quickly write down ideas without filtering. Overcome
                perfectionism and just get your thoughts out to clear mental
                clutter.
              </p>
            </div>

            {/* Principle 2 */}
            <div className="bg-card border border-border rounded-2xl p-8 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-6">
                <ShrinkIcon className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-bold mb-3">2. Make it Shorter</h3>
              <p className="text-muted-foreground">
                Distill complex information into concise keywords. Aiming for
                brevity forces you to identify the core concepts.
              </p>
            </div>

            {/* Principle 3 */}
            <div className="bg-card border border-border rounded-2xl p-8 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-6">
                <RefreshCwIcon className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-bold mb-3">3. Make it Again</h3>
              <p className="text-muted-foreground">
                Rearrange and group thoughts to visualize connections. This
                iterative process refines understanding and primes memory.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-24 px-4">
        <div className="container mx-auto max-w-4xl text-center">
          <h2 className="text-3xl font-bold tracking-tight mb-12">
            Why it works
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center mb-4">
                <BrainIcon className="w-8 h-8 text-secondary-foreground" />
              </div>
              <h4 className="font-semibold text-lg mb-2">Improve Retention</h4>
              <p className="text-sm text-muted-foreground text-center">
                Fewer words require more thought to summarize, fostering deeper
                long-term memory.
              </p>
            </div>

            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center mb-4">
                <RefreshCwIcon className="w-8 h-8 text-secondary-foreground" />
              </div>
              <h4 className="font-semibold text-lg mb-2">
                Visualize Connections
              </h4>
              <p className="text-sm text-muted-foreground text-center">
                See the bigger picture by mapping out how different concepts
                relate to one another.
              </p>
            </div>

            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center mb-4">
                <LightbulbIcon className="w-8 h-8 text-secondary-foreground" />
              </div>
              <h4 className="font-semibold text-lg mb-2">
                Faster Problem-Solving
              </h4>
              <p className="text-sm text-muted-foreground text-center">
                Reduce overwhelm and confusion, allowing for quicker decisions
                and clearer thinking.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 text-center text-sm text-muted-foreground border-t border-border">
        <p>Based on the "Think on Paper" learning methodology.</p>
      </footer>
    </div>);

}