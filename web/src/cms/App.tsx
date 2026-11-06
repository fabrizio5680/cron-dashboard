"use client";
import React, { useCallback } from "react";
import {
  AppBar,
  CircularProgressCenter,
  Drawer,
  FireCMS,
  FireCMSi18nProvider,
  ModeControllerProvider,
  NavigationRoutes,
  Scaffold,
  SideDialogs,
  SnackbarProvider,
  useBuildLocalConfigurationPersistence,
  useBuildModeController,
  useBuildNavigationController,
  useValidateAuthenticator,
  type Authenticator,
} from "@firecms/core";
import {
  FirebaseLoginView,
  type FirebaseSignInProvider,
  type FirebaseUserWrapper,
  useFirebaseAuthController,
  useFirebaseStorageSource,
  useFirestoreDelegate,
  useInitialiseFirebase,
} from "@firecms/firebase";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";
import type { FirebaseApp } from "firebase/app";
import { firebaseConfig, isOwner, postsCollection } from "./config";

const signInOptions: FirebaseSignInProvider[] = ["google.com"];
const authenticator: Authenticator<FirebaseUserWrapper> = ({ user }) =>
  isOwner(user);

// E2E builds (NEXT_PUBLIC_EMULATORS=1) talk to the local Auth/Firestore emulators (ports in firebase.json).
let emulatorsConnected = false;
function maybeConnectEmulators(app: FirebaseApp | undefined) {
  if (!app || emulatorsConnected || process.env.NEXT_PUBLIC_EMULATORS !== "1") return;
  emulatorsConnected = true;
  connectAuthEmulator(getAuth(app), "http://127.0.0.1:9399", { disableWarnings: true });
  connectFirestoreEmulator(getFirestore(app), "127.0.0.1", 8188);
}

export function CmsApp() {
  const { firebaseApp, firebaseConfigLoading, configError } = useInitialiseFirebase({ firebaseConfig });
  maybeConnectEmulators(firebaseApp);
  const modeController = useBuildModeController();
  const userConfigPersistence = useBuildLocalConfigurationPersistence();
  const firestoreDelegate = useFirestoreDelegate({ firebaseApp });
  const storageSource = useFirebaseStorageSource({ firebaseApp });
  const authController = useFirebaseAuthController({ firebaseApp, signInOptions });

  const { authLoading, canAccessMainView, notAllowedError } = useValidateAuthenticator({
    authController,
    authenticator,
    dataSourceDelegate: firestoreDelegate,
    storageSource,
  });

  const navigationController = useBuildNavigationController({
    basePath: "/",
    collections: useCallback(() => [postsCollection], []),
    authController,
    dataSourceDelegate: firestoreDelegate,
  });

  if (firebaseConfigLoading || !firebaseApp) return <CircularProgressCenter />;
  if (configError) return <>{configError}</>;

  return (
    <FireCMSi18nProvider>
      <SnackbarProvider>
        <ModeControllerProvider value={modeController}>
          <FireCMS
            navigationController={navigationController}
            authController={authController}
            userConfigPersistence={userConfigPersistence}
            dataSourceDelegate={firestoreDelegate}
            storageSource={storageSource}
          >
            {({ loading }) => {
              if (loading || authLoading) return <CircularProgressCenter size="large" />;
              if (!canAccessMainView)
                return (
                  <FirebaseLoginView
                    authController={authController}
                    firebaseApp={firebaseApp}
                    signInOptions={signInOptions}
                    notAllowedError={notAllowedError}
                  />
                );
              return (
                <Scaffold autoOpenDrawer={false}>
                  <AppBar title="Cron Dashboard" />
                  <Drawer />
                  <NavigationRoutes />
                  <SideDialogs />
                </Scaffold>
              );
            }}
          </FireCMS>
        </ModeControllerProvider>
      </SnackbarProvider>
    </FireCMSi18nProvider>
  );
}
