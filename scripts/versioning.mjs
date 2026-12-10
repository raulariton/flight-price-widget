const versionPattern =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;

export function parseVersion(version) {
  const match = versionPattern.exec(version);
  if (!match) {
    throw new Error(`Invalid semantic version: ${version}`);
  }

  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease: match[4],
    build: match[5],
  };
}

export function nextStableVersion(version, bump) {
  const parsed = parseVersion(version);
  if (parsed.prerelease) {
    throw new Error(`Expected a stable version, received: ${version}`);
  }

  if (bump === "minor") {
    return `${parsed.major}.${parsed.minor + 1}.0`;
  }
  if (bump === "patch") {
    return `${parsed.major}.${parsed.minor}.${parsed.patch + 1}`;
  }
  throw new Error(`Unsupported version bump: ${bump}`);
}

export function nextFlutterVersion(version, bump) {
  const parsed = parseVersion(version);
  if (parsed.prerelease) {
    throw new Error(`Expected a stable version, received: ${version}`);
  }

  const buildNumber = parsed.build ? Number(parsed.build) : 0;
  if (!Number.isSafeInteger(buildNumber)) {
    throw new Error(`Flutter build number must be an integer: ${version}`);
  }

  return `${nextStableVersion(version, bump)}+${buildNumber + 1}`;
}

export function incrementPrereleaseVersion(version, incrementBy) {
  const parsed = parseVersion(version);
  if (!parsed.prerelease) {
    throw new Error(`Expected a prerelease version, received: ${version}`);
  }
  if (!Number.isSafeInteger(incrementBy) || incrementBy < 0) {
    throw new Error(`Prerelease increment must be a non-negative integer.`);
  }

  const identifiers = parsed.prerelease.split(".");
  const sequence = identifiers.at(-1);
  if (!/^(0|[1-9]\d*)$/.test(sequence)) {
    throw new Error(
      `Prerelease version must end in a numeric sequence, for example ${parsed.major}.${parsed.minor}.${parsed.patch}-dev.0.`,
    );
  }

  identifiers[identifiers.length - 1] = String(Number(sequence) + incrementBy);
  return `${parsed.major}.${parsed.minor}.${parsed.patch}-${identifiers.join(".")}`;
}
