import { Avatar } from "@mantine/core";
import { apiBaseUrl } from "../../redux/api/baseQueryWithAuth";

const UserAvatar = ({ user, imageProps, ...props }) => {
  const image = user?.profilePicture?.url || user?.image || "";
  const serverOrigin = apiBaseUrl.replace(/\/api\/?$/, "");
  const src = image && image.startsWith("/") ? `${serverOrigin}${image}` : image || null;
  return <Avatar src={src} name={user?.fullName}
    alt={user?.fullName || "Profile photo"} radius="xl" color="gray"
    imageProps={{ referrerPolicy: "no-referrer", ...imageProps }} {...props} />;
};

export default UserAvatar;
