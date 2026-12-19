"use client";

import { Component, type ReactNode } from "react";
import { setDigitalTwinAvailability } from "@/lib/digital-twin-availability";

interface DigitalTwinBoundaryProps {
  readonly children: ReactNode;
}

interface DigitalTwinBoundaryState {
  readonly hasError: boolean;
}

/**
 * Isolates the Digital Twin widget so any unexpected client error
 * hides only the chat widget and never takes down the rest of the site.
 */
export class DigitalTwinBoundary extends Component<
  DigitalTwinBoundaryProps,
  DigitalTwinBoundaryState
> {
  constructor(props: DigitalTwinBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): DigitalTwinBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(): void {
    // React already logs the caught error; hide the buttons that open the chat.
    setDigitalTwinAvailability(false);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}
