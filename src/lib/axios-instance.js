// https://medium.com/@iamshahrukhkhan07/how-to-create-http-middleware-with-axios-in-react-next-js-70966ddf7865
import axios from "axios";

const axiosInstance = axios.create({
  // baseURL: process.env.NEXT_PUBLIC_BASE_API_URL,
  timeout: 60000 * 15,
});

axiosInstance.interceptors.request.use(
  (config) => {
    // const accessToken = localStorage.getItem("web_accessToken");
    // Get accessToken from cookie
    const access_token_name = "the_creator_access_token_" + process.env.NEXT_PUBLIC_ENVIRONMENT;
    const accessToken = document.cookie.replace(
      new RegExp(`(?:^|.*;\\s*)${access_token_name}\\s*=\\s*([^;]*).*$|^.*$`),
      "$1",
    );
    /* const accessToken = document.cookie.replace(
      /(?:(?:^|.*;\s*)the_creator_access_token\s*\=\s*([^;]*).*$)|^.*$/,
      "$1",
    ); */

    if (accessToken && accessToken != "undefined") {
      config.headers["Authorization"] = `Bearer ${accessToken}`;
    }
    config.headers["Cache-Control"] = "no-cache";
    config.headers["Pragma"] = "no-cache";
    config.headers["Expires"] = "0";
    // config.headers['Content-Type'] = 'application/json';

    // Add global query params
    if (config.url && config.url.includes(process.env.NEXT_PUBLIC_URL_OPTIMIZER_API)) {
      const keysData = localStorage.getItem("the_creator_keys");
      if (keysData) {
        const keys = JSON.parse(keysData);
        if (keys.workspace && keys.workspace.workspaceCode) {
          config.params = {
            ...config.params,
            workspace_id: keys.workspace.workspaceCode,
          };
        }
      }
    }

    return config;
  },
  (error) => Promise.reject(error),
);

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response && error.response.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      /* const refreshToken = localStorage.getItem('refreshToken');
      try {
        const { data } = await axiosInstance.post('/auth/refresh-token', { token: refreshToken });
        localStorage.setItem("web_accessToken", data.accessToken);
        axiosInstance.defaults.headers.common['Authorization'] = `Bearer ${data.accessToken}`;
        return axiosInstance(originalRequest);
      } catch (refreshError) {
        // Handle token refresh error (e.g., redirect to login)
      } */
    }
    return Promise.reject(error);
  },
);
export default axiosInstance;
