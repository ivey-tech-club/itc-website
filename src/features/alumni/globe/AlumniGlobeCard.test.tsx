import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { AlumniProfile, LocationCluster } from "../alumni-data";
import AlumniGlobeCard from "./AlumniGlobeCard";

const alumniById = new Map<string, AlumniProfile>([
  [
    "1",
    {
      id: "1",
      firstName: "Andrew",
      lastName: "Liu",
      role: "Exec",
      yearOnITC: "2020-2021",
      cohorts: ["2020-2021"],
      company: "Netic",
      jobPosition: "Founder",
      city: "San Francisco",
      state: "CA",
      gradYear: "2022",
      linkedin: "https://www.linkedin.com/in/andrewliu12/",
    },
  ],
  [
    "2",
    {
      id: "2",
      firstName: "Jeffrey",
      lastName: "Chen",
      role: "Exec",
      yearOnITC: "2020-2021",
      cohorts: ["2020-2021"],
      company: "Uber",
      jobPosition: "Product Manager II",
      city: "San Francisco",
      state: "CA",
      gradYear: "2022",
      linkedin: "",
    },
  ],
  [
    "3",
    {
      id: "3",
      firstName: "Cem",
      lastName: "Torun",
      role: "Co-President",
      yearOnITC: "2020-2021",
      cohorts: ["2020-2021"],
      company: "Commure",
      jobPosition: "Director",
      city: "Mountain View",
      state: "CA",
      gradYear: "2022",
      linkedin: "",
    },
  ],
]);

const californiaCluster: LocationCluster = {
  key: "ca",
  label: "California",
  coordinates: [-122.4194, 37.7749],
  count: 3,
  alumniIds: ["1", "2", "3"],
  companies: ["Commure", "Netic", "Uber"],
  locations: ["San Francisco, CA", "Mountain View, CA"],
  members: [
    { id: "1", name: "Andrew Liu", company: "Netic" },
    { id: "2", name: "Jeffrey Chen", company: "Uber" },
    { id: "3", name: "Cem Torun", company: "Commure" },
  ],
};

describe("AlumniGlobeCard", () => {
  it("renders a minimal list of all alumni names grouped by sub-city while hovering", () => {
    render(
      <AlumniGlobeCard
        cluster={californiaCluster}
        screenCoords={{ x: 140, y: 180 }}
        visible={true}
        isPinned={false}
        alumniById={alumniById}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText("California")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("San Francisco")).toBeInTheDocument();
    expect(screen.getByText("Mountain View")).toBeInTheDocument();
    expect(screen.getByText("Andrew Liu")).toBeInTheDocument();
    expect(screen.getByText("Jeffrey Chen")).toBeInTheDocument();
    expect(screen.getByText("Cem Torun")).toBeInTheDocument();
    // Minimal card hides company/role clutter and hides close button while hovering
    expect(screen.queryByText("Founder")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Close" })).not.toBeInTheDocument();
  });

  it("shows a single-city subtitle and allows closing when clicked/pinned", () => {
    const onClose = vi.fn();
    const ontarioCluster: LocationCluster = {
      key: "on",
      label: "Ontario",
      coordinates: [-79.3832, 43.6532],
      count: 1,
      alumniIds: ["4"],
      companies: ["EY"],
      locations: ["Toronto, ON"],
      members: [{ id: "4", name: "Maanasa Pillai", company: "EY" }],
    };

    render(
      <AlumniGlobeCard
        cluster={ontarioCluster}
        screenCoords={{ x: 200, y: 220 }}
        visible={true}
        isPinned={true}
        onClose={onClose}
      />,
    );

    expect(screen.getByText("Ontario")).toBeInTheDocument();
    expect(screen.getByText("Toronto")).toBeInTheDocument();
    expect(screen.getByText("Maanasa Pillai")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
