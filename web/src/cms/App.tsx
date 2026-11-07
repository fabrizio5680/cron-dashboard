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
import { maybeConnectEmulators } from "../firebase-app";
import { getFirestore } from "firebase/firestore";
import { postsCollections } from "./config";
import { listJobs } from "../blog/data";
import { firebaseConfig, isOwner } from "../firebase";

const signInOptions: FirebaseSignInProvider[] = ["google.com"];
const authenticator: Authenticator<FirebaseUserWrapper> = ({ user }) =>
  isOwner(user);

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
    basePath: "/admin",
    // The Registry is owner-only (rules), so read it only once the owner is signed in.
    collections: useCallback(
      async () =>
        firebaseApp && isOwner(authController.user) ? postsCollections(await listJobs(getFirestore(firebaseApp))) : [],
      [firebaseApp, authController.user],
    ),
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
                  <AppBar title="Hermes Dashboard" />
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
