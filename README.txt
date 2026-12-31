MDS dependency recovery bundle

Purpose
-------
Restore the package manifest and lockfile from the original MDS Phase 1.1 project after `npm audit fix --force` changed react-scripts to 0.0.0 and replaced the dependency tree.

Files
-----
- package.json
- package-lock.json

Important
---------
These files restore the known project baseline:
- react-scripts 5.0.1
- firebase 12.10.0
- react 19.2.4
- react-router-dom 7.13.1

This restores the intended build toolchain. It does NOT mean the old dependency tree is vulnerability-free. Do not run `npm audit fix --force` again.

Recovery steps (run from your mds_website folder)
-------------------------------------------------
1. Keep a backup of the current package files:
   cp package.json package.json.after-force.bak
   cp package-lock.json package-lock.json.after-force.bak

2. Extract this ZIP into the current `mds_website` folder and allow it to replace package.json and package-lock.json.

3. Reinstall exactly from the restored lockfile:
   rm -rf node_modules
   npm ci

4. Verify the project before changing dependencies:
   npm run build
   npm test -- --watchAll=false

5. Then inspect vulnerabilities and apply only non-breaking updates:
   npm audit
   npm audit fix
   npm audit

Do NOT use `npm audit fix --force`. The previous log shows that it selected react-scripts@0.0.0 and removed the build tool. It also caused a major Firebase upgrade.

If `npm audit fix` still reports issues, send the new complete npm audit summary and npm audit fix output before applying overrides or major upgrades.
