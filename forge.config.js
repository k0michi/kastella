const fs = require('fs');
const path = require('path');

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
    icon: "assets/kastella",
    // Packaging breaks the signature that Electron ships with, and macOS reports
    // a downloaded app with a broken signature as damaged. An ad-hoc signature
    // needs no Apple Developer account.
    osxSign: {
      identity: "-",
      identityValidation: false,
      preAutoEntitlements: false,
      preEmbedProvisioningProfile: false,
      continueOnError: false,
      // The hardened runtime would refuse to load Electron Framework, since
      // ad-hoc signatures have no team ID
      optionsForFile: () => ({ hardenedRuntime: false, timestamp: "none" })
    },
    // Only ship what is needed at runtime
    ignore: [/^\/(?!(assets|dist|node_modules|package\.json)(\/|$))/]
  },
  hooks: {
    // Packaging an old stable build as Kastella Dev would open the real notes
    prePackage: async () => {
      const channel = isStable ? "stable" : "dev";
      const built = fs.readFileSync(path.join(__dirname, "dist/main/channel.txt"), "utf-8");

      if (built !== channel) {
        throw new Error(`dist contains a ${built} build, but the channel is ${channel}. Run "yarn package" or "yarn package:stable" to rebuild.`);
      }
    }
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
