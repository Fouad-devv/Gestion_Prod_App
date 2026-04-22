// src/hooks/useData.jsx
import { useState, useEffect, useCallback } from "react";
import useAxiosPrivate from "../api/useAxiosPrivate";

export const useData = (path, deps = []) => {
  const axiosPrivate = useAxiosPrivate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axiosPrivate.get(path);
      setData(res.data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [path, axiosPrivate]);

  useEffect(() => {
    load();
  }, [load, ...deps]);

  return { data, loading, error, reload: load };
};