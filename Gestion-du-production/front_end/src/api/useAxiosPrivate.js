import { useMemo } from "react";
import axios from "axios";
import { useKeycloak } from "@react-keycloak/web";

const useAxiosPrivate = () => {
  const { keycloak } = useKeycloak();

  const axiosPrivate = useMemo(() => {
    const instance = axios.create({
      baseURL: "http://localhost:5000",
    });

    instance.interceptors.request.use(async (config) => {
      if (!keycloak?.authenticated) return config;

      try {
        // true = force refresh — guarantees a valid token
        await keycloak.updateToken(30);
      } catch (err) {
        console.error("Token refresh failed, redirecting to login", err);
        keycloak.login();
        return Promise.reject(err);
      }

      // Read token AFTER updateToken resolves
      config.headers.Authorization = `Bearer ${keycloak.token}`;
      console.log("Token attached:", keycloak.token?.slice(0, 20) + "...");
      return config;
    });

    return instance;
  }, [keycloak]);

  return axiosPrivate;
};

export default useAxiosPrivate;