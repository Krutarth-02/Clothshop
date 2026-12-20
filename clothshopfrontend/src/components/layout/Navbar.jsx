import { clearSessionHints, getSessionUserId } from "../../redux/api/baseQueryWithAuth";
import ActionMenu, { ActionMenuItems } from "../common/ActionMenu";
import CommonDrawer from "../common/CommonDrawer";
import UserAvatar from "../common/UserAvatar";
import { useState } from "react";
import { useGetProfileQuery, useLogoutMutation } from "../../redux/auth/authApi";
import { useGetNotificationsQuery } from "../../redux/auth/notificationApi";
import { useGetCartQuery } from "../../redux/auth/cartApi";
import { useGetWishlistQuery } from "../../redux/auth/wishlistApi";
import { useMediaQuery } from "@mantine/hooks";
import { Link, useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ActionIcon,
  Anchor,
  Box,
  Burger,
  Button,
  Divider,
  Group,
  Indicator,
  Stack,
  Text,
  useMantineTheme,
} from "@mantine/core";
import {
  ArrowUpRight,
  Bell,
  ChevronDown,
  Moon,
  Heart,
  LogOut,
  Trash2,
  ShoppingBag,
  SunMedium,
  User,
  X,
} from "lucide-react";
import BrandLogo from "../common/BrandLogo";
import NotificationDrawer from "./NotificationDrawer";
import useBellRing from "../../hooks/useBellRing";
import ProductSearch from "./ProductSearch";
import DeleteAccountModal from "../common/DeleteAccountModal";

const shopLinks = [
  {
    label: "Home",
    to: "/",
  },
  {
    label: "Shop All",
    to: "/shop",
  },
  {
    label: "New Arrivals",
    to: "/new-arrivals",
  },
  {
    label: "Women",
    to: "/women",
  },
  {
    label: "Men",
    to: "/men",
  },
  {
    label: "Accessories",
    to: "/accessories",
  },
  {
    label: "About Us",
    to: "/about",
  },
];
const accountLinks = [
  {
    label: "Forgot password",
    to: "/forgot-password",
  },
  {
    label: "Verify code",
    to: "/verify-otp",
  },
  {
    label: "Reset password",
    to: "/reset-password",
  },
];

const GuestAccountButtons = ({ onNavigate }) => (
  <Group gap={6} wrap="nowrap">
    <Button component={Link} to="/login" onClick={onNavigate} size="compact-sm" variant="default" h={36}>
      Login
    </Button>
    <Button component={Link} to="/register" onClick={onNavigate} size="compact-sm" color="dark" h={36}>
      Sign Up
    </Button>
  </Group>
);

const Navbar = ({ colorScheme, toggleColorScheme }) => {
  const signedIn = Boolean(getSessionUserId());
  const cartQuery = useGetCartQuery(undefined, { skip: !signedIn });
  const wishlistQuery = useGetWishlistQuery(undefined, { skip: !signedIn });
  const cartCount = cartQuery.currentData?.cart?.totalItems || 0;
  const wishlistCount = wishlistQuery.currentData?.wishlist?.totalItems || 0;
  const {
    data: profile,
    isLoading: checkingAccount,
    error: profileError,
    refetch: retryProfile,
  } = useGetProfileQuery(undefined, { skip: !signedIn });
  const user = signedIn && !profileError ? profile?.data : null;
  const [logout, { isLoading: signingOut }] = useLogoutMutation();
  const signOut = async () => {
    try {
      await logout().unwrap();
    } catch (error) {
      if (error?.status !== 401) {
        toast.error(error?.data?.message || "Unable to sign out. Please try again.");
        return;
      }
    }
    clearSessionHints();
    window.location.assign("/login");
  };
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notifications = useGetNotificationsQuery(user?._id, {
    skip: !user?._id,
    pollingInterval: 60_000,
  });
  const unreadCount = notifications.currentData?.data?.filter((item) => !item.isRead).length || 0;
  const ringKey = useBellRing(unreadCount, notifications.isSuccess);
  const { pathname } = useLocation();
  const theme = useMantineTheme();
  const desktop = useMediaQuery(`(min-width: ${theme.breakpoints.xl})`);
  const actionSize = desktop ? 36 : 44;
  const { gutter = { base: 16, sm: 24, lg: 40 } } = theme.other || {};

  const accountActions = user ? [
    {
      label: signingOut ? "Signing out..." : "Sign out",
      icon: <LogOut size={17} />,
      action: signOut,
    },
    {
      label: "Delete account",
      icon: <Trash2 size={17} />,
      danger: true,
      action: () => setDeleteOpen(true),
    },
  ] : [];
  const accountItems = user
    ? [
        { label: "My profile", to: "/profile", icon: <User size={17} /> },
        { label: `Shopping bag (${cartCount})`, to: "/cart", icon: <ShoppingBag size={17} /> },
        { label: "Wishlist", to: "/wishlist", icon: <Heart size={17} /> },
        {
          label: "Notifications",
          icon: <Bell size={17} />,
          action: () => setNotificationsOpen(true),
        },
      ]
    : signedIn
      ? checkingAccount
        ? []
        : [{ label: "Retry account", action: retryProfile }]
      : accountLinks;

  return (
    <>
      <Group justify="center" gap={15} px={20} py={9} bg="#1a1a1a" c="#f8f9fa">
        <Text size="10px">A wardrobe that tells your story.</Text>
        <Anchor
          component={Link}
          to="/new-arrivals"
          size="10px"
          c="#e3e4c9"
          style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
        >
          Shop new arrivals <ArrowUpRight size={12} />
        </Anchor>
      </Group>
      <Box
        component="header"
        pos="sticky"
        top={0}
        style={{
          zIndex: 100,
          background: "var(--mantine-color-body)",
          borderBottom: "1px solid var(--mantine-color-default-border)",
        }}
      >
        <Group
          component="nav"
          aria-label="Main navigation"
          justify="space-between"
          wrap="nowrap"
          gap={12}
          px={gutter}
          maw={1600}
          mx="auto"
          mih={{ base: 72, lg: 85 }}
          style={{ display: "grid", gridTemplateColumns: desktop ? "minmax(0, 1fr) auto minmax(0, 1fr)" : "auto minmax(0, 1fr)", alignItems: "center" }}
        >
          <Anchor
            component={Link}
            to="/"
            underline="never"
            c="var(--mantine-color-text)"
            aria-label="HiFashionHub home"
            style={{
              flexShrink: 0,
              minHeight: 44,
              display: "inline-flex",
              alignItems: "center",
              justifySelf: "start",
            }}
          >
            <Box visibleFrom="sm"><BrandLogo /></Box>
            <Box hiddenFrom="sm" component="img" src={import.meta.env.BASE_URL + "brand-mark.svg"} alt="" w={34} h={34} />
          </Anchor>
          <Group gap={16} visibleFrom="xl" wrap="nowrap" justify="center" align="center">
            {shopLinks.map((link) => (
              <Anchor
                key={link.label}
                component={Link}
                to={link.to}
                aria-current={pathname === link.to ? "page" : undefined}
                fw={pathname === link.to ? 700 : 400}
                size="13px"
                c="var(--mantine-color-text)"
                underline="hover"
                style={{ whiteSpace: "nowrap", display: "inline-flex", alignItems: "center", minHeight: 44 }}
              >
                {link.label}
              </Anchor>
            ))}
          </Group>
          <Group
            gap={{ base: 4, sm: 8, xl: 4 }}
            wrap="nowrap"
            justify="flex-end"
            align="center"
            style={{ minWidth: 0, justifySelf: "end" }}
          >
            <ProductSearch key={pathname} iconSize={actionSize} onOpen={() => { setMenuOpen(false); setNotificationsOpen(false); }} />
            {signedIn && (
              <>
                <Indicator
                  key={`dot-${ringKey}`}
                  classNames={{ indicator: ringKey ? "badge-blink-dot" : undefined }}
                  disabled={!unreadCount}
                  size={8}
                  color="green"
                  offset={7}
                >
                  <ActionIcon
                    variant="subtle"
                    color="gray"
                    size={actionSize}
                    aria-label={
                      unreadCount
                        ? `Notifications, ${unreadCount} unread`
                        : "Notifications"
                    }
                    aria-haspopup="dialog"
                    aria-expanded={notificationsOpen}
                    onClick={() => {
                      setMenuOpen(false);
                      setNotificationsOpen(true);
                    }}
                  >
                    <span key={`bell-${ringKey}`} className={ringKey ? "bell-ring" : undefined}><Bell size={20} /></span>
                  </ActionIcon>
                </Indicator>
                <ActionIcon component={Link} to="/wishlist" variant="subtle" color="gray" size={actionSize}
                  aria-label="Wishlist">
                  <Heart size={20} fill={wishlistCount ? "var(--mantine-color-red-6)" : "none"} color={wishlistCount ? "var(--mantine-color-red-6)" : "currentColor"} />
                </ActionIcon>
                <Indicator
                  label={cartCount > 99 ? "99+" : cartCount}
                  disabled={!cartCount}
                  size={18}
                  color="dark"
                  offset={5}
                >
                  <ActionIcon
                    component={Link}
                    to="/cart"
                    variant="subtle"
                    color="gray"
                    size={actionSize}
                    aria-label={`Shopping cart, ${cartCount} items`}
                  >
                    <ShoppingBag size={20} />
                  </ActionIcon>
                </Indicator>
              </>
            )}
            <ActionIcon
              visibleFrom="xs"
              variant="subtle"
              color="gray"
              size={actionSize}
              aria-label={`Switch to ${colorScheme === "dark" ? "light" : "dark"} theme`}
              onClick={toggleColorScheme}
            >
              {colorScheme === "dark" ? (
                <SunMedium size={19} />
              ) : (
                <Moon size={19} />
              )}
            </ActionIcon>
            {signedIn ? <Box visibleFrom="xl">
              <ActionMenu width={230} radius="md" offset={8}
                items={[...accountItems, ...accountActions]} disabled={signingOut} onAction={() => setMenuOpen(false)}
                label={user ? user.fullName : "Your account"}
                target={<Button
                    variant="default"
                    color="gray"
                    size="sm"
                    radius="xl"
                    h={44}
                    pl={6}
                    pr={12}
                    styles={{
                      inner: { gap: 9 },
                      section: { marginInline: 0, flexShrink: 0 },
                      label: { fontSize: 13, fontWeight: 500, lineHeight: 1.2 },
                    }}
                    loading={signingOut || (signedIn && checkingAccount)}
                    leftSection={user ? (
                      <UserAvatar user={user}
                        size={32} radius="xl" color="gray" variant="light"
                        styles={{ root: { border: "1px solid var(--mantine-color-default-border)", background: "var(--mantine-color-default-hover)" }, placeholder: { fontSize: 13, fontWeight: 600 } }}
                        />
                    ) : <User size={18} />}
                    rightSection={<ChevronDown size={14} strokeWidth={1.7} color="var(--mantine-color-dimmed)" />}
                  >
                    {user ? "My account" : "Account"}
                  </Button>} />
            </Box> : <GuestAccountButtons />}
            <Burger
              opened={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
              hiddenFrom="xl"
              size="sm"
              w={44}
              h={44}
              aria-label={menuOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
            />
          </Group>
        </Group>
      </Box>
      {deleteOpen && user && (
        <DeleteAccountModal
          email={user.email}
          onClose={() => setDeleteOpen(false)}
        />
      )}
      <NotificationDrawer
        open={notificationsOpen}
        handleClose={() => setNotificationsOpen(false)}
        signedIn={signedIn}
        query={notifications}
      />
      <CommonDrawer
        open={menuOpen && !desktop}
        handleClose={() => setMenuOpen(false)}
        title="HiFashionHub"
        width="min(24rem, 100vw)"
        position="right"
        overlayProps={{ backgroundOpacity: 0.35, blur: 3 }}
        closeButtonProps={{ size: 44, icon: <X size={18} />, "aria-label": "Close navigation" }}
        styles={{
          header: { borderBottom: "1px solid var(--mantine-color-default-border)", paddingInline: 20 },
          title: { fontSize: 14, fontWeight: 600, letterSpacing: 1 },
          body: { paddingBottom: "max(24px, env(safe-area-inset-bottom))" },
        }}
      >
        <Stack
          component="nav"
          id="mobile-navigation"
          aria-label="Mobile navigation"
          gap={20}
          py="md"
        >
          <Text size="xs" c="dimmed" style={{ letterSpacing: 2 }}>
            SHOP &amp; DISCOVER
          </Text>
          <Stack gap={2}>
          {shopLinks.map((link) => (
            <Anchor
              key={link.label}
              component={Link}
              to={link.to}
              aria-current={pathname === link.to ? "page" : undefined}
              fw={pathname === link.to ? 600 : 400}
              onClick={() => setMenuOpen(false)}
              size="md"
              c="var(--mantine-color-text)"
              underline="never"
              style={{
                display: "flex", alignItems: "center", padding: "10px 12px", minHeight: 44, borderRadius: 8,
                background: pathname === link.to ? "var(--mantine-color-default-hover)" : undefined,
              }}
            >
              <Group justify="space-between" w="100%" wrap="nowrap">
                {link.label}
                <ArrowUpRight size={16} color="var(--mantine-color-dimmed)" />
              </Group>
            </Anchor>
          ))}
          </Stack>
          <Divider />
          {!user && <Anchor
            component={Link}
            to="/cart"
            onClick={() => setMenuOpen(false)}
            c="var(--mantine-color-text)"
            size="lg"
            style={{
              minHeight: 44,
              display: "flex",
              alignItems: "center",
              gap: 10,
            }}
          >
            <ShoppingBag size={19} /> Shopping bag ({cartCount})
          </Anchor>}
          <Button
            hiddenFrom="xs"
            variant="default"
            onClick={toggleColorScheme}
            leftSection={
              colorScheme === "dark" ? (
                <SunMedium size={18} />
              ) : (
                <Moon size={18} />
              )
            }
            mih={44}
          >
            Switch to {colorScheme === "dark" ? "light" : "dark"} theme
          </Button>
          {!user && <Divider />}
          <Text size="xs" c="dimmed" style={{ letterSpacing: 2 }}>
            {user ? "MY ACCOUNT" : "ACCOUNT & HELP"}
          </Text>
          {user && (
            <Group wrap="nowrap" gap={12} p="md" style={{
              border: "1px solid var(--mantine-color-default-border)", borderRadius: 10,
              background: "var(--mantine-color-default-hover)",
            }}>
              <UserAvatar user={user}
                size={42} radius="xl" color="gray" style={{ flexShrink: 0 }} />
              <Box style={{ minWidth: 0 }}>
                <Text size="sm" fw={600} truncate>{user.fullName}</Text>
                {user.email && <Text size="xs" c="dimmed" truncate mt={3}>{user.email}</Text>}
              </Box>
            </Group>
          )}
          {signedIn && checkingAccount && (
            <Text size="sm" c="dimmed">
              Checking your account...
            </Text>
          )}
          {!signedIn && <GuestAccountButtons onNavigate={() => setMenuOpen(false)} />}
          <Stack gap={4}>
            <ActionMenuItems
              items={accountItems}
              mobile disabled={signingOut} onAction={() => setMenuOpen(false)} />
          </Stack>
          {user && <>
            <Divider />
            <Stack gap={4}>
              <ActionMenuItems items={accountActions}
                mobile disabled={signingOut} onAction={() => setMenuOpen(false)} />
            </Stack>
          </>}
        </Stack>
      </CommonDrawer>
    </>
  );
};

export default Navbar;
