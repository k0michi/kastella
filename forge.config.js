// Stable builds must be requested explicitly (see package.json)
const isStable = process.env.KASTELLA_CHANNEL === 'stable';

module.exports = {
  packagerConfig: {
    appBundleId: "com.koyomiji.kastella",
    // A separate app, so that it never replaces the installed one
    ...(!isStable && {
      name: "Kastella Dev",
      appBundleId: "com.koyomiji.kastella.dev"
    }),
    icon: "assets/kastella"
  },
  makers: [
    {
      name: "@electron-forge/maker-squirrel",
      config: {}
    },
    {
      name: "@electron-forge/maker-zip",
      platforms: [
        "darwin"
      ]
    },
    {
      name: "@electron-forge/maker-deb",
      config: {
        options: {
          icon: "assets/kastella_512.png"
        }
      }
    },
    {
      name: "@electron-forge/maker-rpm",
      config: {}
    }
  ]
};