"use client";

import { useMemo } from "react";
import { type AlumniProfile, type LocationCluster, type LocationClusterMember } from "../alumni-data";
import styles from "./AlumniGlobe.module.css";

interface AlumniGlobeCardProps {
  cluster: LocationCluster;
  screenCoords: { x: number; y: number };
  visible: boolean;
  isPinned?: boolean;
  flipX?: boolean;
  flipY?: boolean;
  alumniById?: ReadonlyMap<string, AlumniProfile>;
  onClose: () => void;
}

interface CityMemberGroup {
  city: string;
  members: LocationClusterMember[];
}

function stripRegionSuffix(locationLabel: string) {
  return locationLabel.replace(/,\s*[^,]+$/, "").trim();
}

export default function AlumniGlobeCard({
  cluster,
  screenCoords,
  visible,
  isPinned = false,
  flipX = false,
  flipY = false,
  alumniById,
  onClose,
}: AlumniGlobeCardProps) {
  const { cityGroups, hasMultipleCities, singleCitySubtitle } = useMemo(() => {
    const orderedCityNames = (cluster.locations ?? [])
      .map(stripRegionSuffix)
      .filter(Boolean);

    const groupsMap = new Map<string, LocationClusterMember[]>();
    for (const cityName of orderedCityNames) {
      groupsMap.set(cityName, []);
    }

    for (const member of cluster.members) {
      const profileCity = alumniById?.get(member.id)?.city?.trim() || orderedCityNames[0] || cluster.label;
      const bucket = groupsMap.get(profileCity);
      if (bucket) {
        bucket.push(member);
      } else {
        groupsMap.set(profileCity, [member]);
      }
    }

    const groups: CityMemberGroup[] = Array.from(groupsMap.entries())
      .filter(([, members]) => members.length > 0)
      .map(([city, members]) => ({ city, members }));

    const multiCity = groups.length > 1;
    const onlyCity = groups.length === 1 ? groups[0].city : "";
    const subtitle = !multiCity && onlyCity && onlyCity !== cluster.label ? onlyCity : "";

    return {
      cityGroups: groups,
      hasMultipleCities: multiCity,
      singleCitySubtitle: subtitle,
    };
  }, [alumniById, cluster.label, cluster.locations, cluster.members]);

  if (!visible) return null;

  const classNames = [
    styles.trackingCard,
    isPinned ? styles.trackingCardPinned : styles.trackingCardHover,
    flipX ? styles.trackingCardFlipX : "",
    flipY ? styles.trackingCardFlipY : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={classNames}
      style={{
        left: `${screenCoords.x}px`,
        top: `${screenCoords.y}px`,
      }}
      role={isPinned ? "dialog" : "tooltip"}
      aria-label={`Alumni in ${cluster.label}`}
      onClick={(e) => e.stopPropagation()}
    >
      <div className={styles.cardHeader}>
        <div>
          <h3 className={styles.cardCityTitle}>{cluster.label}</h3>
          {singleCitySubtitle ? <p className={styles.cardCitySubtitle}>{singleCitySubtitle}</p> : null}
        </div>
        <div className={styles.cardHeaderActions}>
          <span className={styles.cardBadge}>{cluster.count}</span>
          {isPinned ? (
            <button
              type="button"
              className={styles.cardCloseBtn}
              onClick={onClose}
              aria-label="Close"
            >
              ×
            </button>
          ) : null}
        </div>
      </div>

      <div className={styles.namesBody}>
        {hasMultipleCities ? (
          cityGroups.map((group) => (
            <div key={group.city} className={styles.cityGroup}>
              <h4 className={styles.cityGroupHeading}>{group.city}</h4>
              <ul className={styles.namesList}>
                {group.members.map((member) => (
                  <li key={member.id} className={styles.nameItem}>
                    {member.name}
                  </li>
                ))}
              </ul>
            </div>
          ))
        ) : (
          <ul className={styles.namesList}>
            {cluster.members.map((member) => (
              <li key={member.id} className={styles.nameItem}>
                {member.name}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
