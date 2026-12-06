"use client";

import Image from "next/image";
import { useState } from "react";

import type { AlumniProfile } from "./alumni-data";
import { getAlumniName, safeLinkedInUrl } from "./alumni-data";
import { getAlumniHeadshot } from "./alumni-headshots";
import styles from "./Alumni.module.css";
import {
  TEAM_2023_2024,
  TEAM_2024_2025,
  TEAM_2025_2026,
  type CohortMember,
} from "./cohort-rosters";
import { CURRENT_TEAM } from "./current-team";

type CohortSection = {
  id: string;
  label: string;
  members: readonly CohortMember[];
};

function displayCohort(cohort: string) {
  return cohort.replace(/(\d{4})-(\d{4})/, "$1-$2");
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function memberSubtitle(member: Pick<CohortMember, "title">) {
  return member.title;
}

function employmentDescription(profile: Pick<AlumniProfile, "jobPosition" | "company">) {
  const jobPosition = profile.jobPosition.trim();
  const company = profile.company.trim();

  if (!jobPosition && !company) return undefined;
  if (!jobPosition) return `@ ${company}`;
  if (!company) return jobPosition;
  return `${jobPosition} @ ${company}`;
}

function sectionSlug(sectionId: string) {
  return sectionId.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function CohortRosterCard({ member }: { member: CohortMember }) {
  const content = (
    <>
      <span className={styles.cohortRosterImage} aria-hidden="true">
        {member.image ? (
          <Image
            src={member.image}
            alt=""
            fill
            sizes="(max-width: 680px) 100px, 128px"
          />
        ) : (
          initials(member.name)
        )}
      </span>
      <span className={styles.cohortRosterCopy}>
        <strong>{member.name}</strong>
        <span>{memberSubtitle(member)}</span>
        {member.description ? (
          <span className={styles.cohortRosterDescription}>{member.description}</span>
        ) : null}
      </span>
    </>
  );

  return (
    <li>
      {member.linkedin ? (
        <a
          className={styles.cohortRosterMember}
          href={member.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${member.name} on LinkedIn`}
        >
          {content}
        </a>
      ) : (
        <div className={styles.cohortRosterMember}>{content}</div>
      )}
    </li>
  );
}

function createKnownSections(team: readonly CohortMember[]): CohortSection[] {
  const departments = Array.from(
    new Set(
      team
        .filter(
          (member): member is CohortMember & { department: string } =>
            Boolean(member.department) && member.department !== "Leadership",
        )
        .map((member) => member.department),
    ),
  );

  return [
    {
      id: "presidents",
      label: "Presidents",
      members: team.filter((member) => member.department === "Leadership"),
    },
    ...departments.map((department) => ({
      id: department,
      label: department,
      members: team.filter((member) => member.department === department),
    })),
  ];
}

function createUnknownSections(team: readonly CohortMember[]): CohortSection[] {
  return [
    {
      id: "presidents",
      label: "Presidents",
      members: team.filter((member) => member.department === "Leadership"),
    },
    {
      id: "executives",
      label: "Executives",
      members: team.filter((member) => member.department !== "Leadership"),
    },
  ];
}

function createHistoricalSections(
  cohort: string,
  alumni: readonly AlumniProfile[],
): CohortSection[] {
  const members = alumni
    .filter((profile) => profile.cohorts.includes(cohort))
    .sort((left, right) => {
      const leftLeader = /president/i.test(left.role) ? 0 : 1;
      const rightLeader = /president/i.test(right.role) ? 0 : 1;
      return leftLeader - rightLeader || getAlumniName(left).localeCompare(getAlumniName(right));
    })
    .map((profile) => ({
      name: getAlumniName(profile),
      department: /president/i.test(profile.role) ? "Leadership" : undefined,
      title: profile.role || "Executive",
      description: employmentDescription(profile),
      image: getAlumniHeadshot(profile) ?? undefined,
      linkedin: safeLinkedInUrl(profile.linkedin) || undefined,
    }));

  return createUnknownSections(members);
}

function CohortRoster({ sections }: { sections: readonly CohortSection[] }) {
  return (
    <div className={styles.cohortRoster}>
      {sections.map((section) => {
        const headingId = `cohort-section-${sectionSlug(section.id)}`;

        return (
          <section
            className={styles.cohortRosterSection}
            key={section.id}
            aria-labelledby={headingId}
          >
            <h3 id={headingId}>{section.label}</h3>
            <ul className={styles.cohortRosterList} aria-label={section.label}>
              {section.members.map((member) => (
                <CohortRosterCard key={member.name} member={member} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

export default function AlumniCohorts({ alumni = [] }: { alumni?: readonly AlumniProfile[] }) {
  const earlierCohorts = Array.from(new Set(alumni.flatMap((profile) => profile.cohorts)))
    .filter(
      (cohort) =>
        cohort !== "2025-2026" && cohort !== "2026-2027" && cohort !== "2024-2025" && cohort !== "2023-2024",
    )
    .sort((left, right) => right.localeCompare(left));
  const cohortOptions = ["2026-2027", "2025-2026", "2024-2025", "2023-2024", ...earlierCohorts];
  const [selectedCohort, setSelectedCohort] = useState("2026-2027");
  const isCurrent = selectedCohort === "2026-2027";
  const displayTitle = isCurrent
    ? "2026-2027 executive team"
    : `${displayCohort(selectedCohort)} alumni`;
  const selectedSections =
    selectedCohort === "2026-2027"
      ? createKnownSections(CURRENT_TEAM)
      : selectedCohort === "2025-2026"
        ? createKnownSections(TEAM_2025_2026)
        : selectedCohort === "2024-2025"
          ? createKnownSections(TEAM_2024_2025)
          : selectedCohort === "2023-2024"
            ? createUnknownSections(TEAM_2023_2024)
            : createHistoricalSections(selectedCohort, alumni);

  return (
    <section
      className={styles.cohortsSection}
      id="alumni-years"
      aria-labelledby="cohorts-title"
    >
      <div className={styles.cohortsHeader}>
        <div>
          <p>{isCurrent ? "02 / Current team" : "02 / Alumni"}</p>
          <h2 id="cohorts-title">{displayTitle}</h2>
        </div>
      </div>

      <div className={styles.cohortPicker} role="group" aria-label="Choose an ITC cohort">
        {cohortOptions.map((cohort) => (
          <button
            type="button"
            key={cohort}
            aria-pressed={selectedCohort === cohort}
            onClick={() => setSelectedCohort(cohort)}
          >
            {displayCohort(cohort)}
          </button>
        ))}
      </div>

      <div className={styles.cohortCanvas}>
        <div
          className={styles.cohortView}
          aria-label={displayTitle}
        >
          <CohortRoster sections={selectedSections} />
        </div>
      </div>
    </section>
  );
}
