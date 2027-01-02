jest.mock("firebase/app", () => ({
  initializeApp: jest.fn(() => ({ name: "mds-test-app" })),
}));
jest.mock("firebase/firestore", () => ({
  getFirestore: jest.fn(() => ({ name: "mds-test-db" })),
}));
jest.mock("firebase/auth", () => ({ getAuth: jest.fn() }));

test("public Firebase configuration does not initialize Authentication", () => {
  jest.isolateModules(() => {
    const { app, db } = require("./config");
    expect(app.name).toBe("mds-test-app");
    expect(db.name).toBe("mds-test-db");
  });

  expect(require("firebase/auth").getAuth).not.toHaveBeenCalled();
});
