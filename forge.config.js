// Stable builds must be requested explicitly (see package.json)
const isStable = process.env.KASTELLA_CHANNEL === 'stable';

// The channels are separate apps, so that neither replaces the other
const productName = isStable ? "Kastella" : "Kastella Dev";
const packageName = isStable ? "kastella" : "kastella-dev";

const linuxOptions = {
  name: packageName,
  productName,
  bin: packageName,
  icon: "assets/kastella_512.png"
};

module.exports = {
  packagerConfig: {
    name: productName,
    appBundleId: isStable ? "com.koyomiji.kastella" : "com.koyomiji.kastella.dev",
    // Must match "bin" of the Linux packages
    ...(process.platform === "linux" && { executableName: packageName }),
    icon: "assets/kastella"
  },
  makers: [
    {
      name: "@electron-forge/maker-squirrel",
      config: {
        // Squirrel does not accept hyphens
        name: packageName.replace("-", "_")
      }
    },
    {
      name: "@electron-forge/maker-zip",
      platforms: [
        "darwin"
      ]
    },
    {
      name: "@electron-forge/maker-deb",
      config: { options: linuxOptions }
    },
    {
      name: "@electron-forge/maker-rpm",
      config: { options: linuxOptions }
    }
  ]
};
