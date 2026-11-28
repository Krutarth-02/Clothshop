import { createElement, useMemo, useState } from "react";
import { Anchor, Badge, Button, Group, Image, Modal, Paper, ScrollArea, SimpleGrid, Stack, Table, Text, TextInput, Textarea, ThemeIcon, Title } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { useDispatch } from "react-redux";
import { Boxes, ChevronDown, CircleHelp, CreditCard, LayoutDashboard, LogOut, Menu, Package, Plus, Search, Settings, ShoppingBag, Star, Users, Warehouse } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import ErrorAlert from "../../components/common/ErrorAlert";
import LoadingState from "../../components/common/Loader";
import { formatPrice } from "../../components/product/productOptions";
import { useGetWorkspaceProductsQuery } from "../../redux/auth/productApi";
import { useCreateWorkspaceMutation, useGetMyWorkspacesQuery } from "../../redux/auth/workspaceApi";
import { useLogoutMutation } from "../../redux/auth/authApi";
import { api } from "../../redux/api/api";
import { clearSessionHints } from "../../redux/api/baseQueryWithAuth";
import "./adminDashboard.css";

const initialValues = { name: "", slug: "", description: "", logo: "" };
const emptyProducts = [];
const navItems = [
  { label: "Dashboard", icon: LayoutDashboard, active: true },
  { label: "Products", icon: ShoppingBag, href: "#products" },
  { label: "Inventory", icon: Warehouse, href: "#inventory" },
  { label: "Customers", icon: Users },
  { label: "Reviews", icon: Star },
  { label: "Payments", icon: CreditCard },
];

export default function AdminDashboard() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [values, setValues] = useState(initialValues);
  const [error, setError] = useState("");
  const [opened, { open, close }] = useDisclosure(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { currentData, isLoading, isError, refetch } = useGetMyWorkspacesQuery();
  const [createWorkspace, { isLoading: isCreating }] = useCreateWorkspaceMutation();
  const [logout, { isLoading: isSigningOut }] = useLogoutMutation();
  const workspaces = currentData?.workspaces || currentData?.data || [];
  const selectedWorkspace = workspaces[0];
  const { currentData: productsResponse, isLoading: productsLoading, isError: productsError, refetch: refetchProducts } =
    useGetWorkspaceProductsQuery({ workspaceId: selectedWorkspace?._id }, { skip: !selectedWorkspace?._id });
  const products = productsResponse?.products || emptyProducts;
  const stockCount = useMemo(() => products.reduce((sum, product) => sum + (Number(product.stock) || 0), 0), [products]);
  const stockedProducts = useMemo(() => [...products].sort((a, b) => (Number(b.stock) || 0) - (Number(a.stock) || 0)).slice(0, 4), [products]);
  const recentProducts = products.slice(0, 5);

  const update = (field) => (event) => setValues((current) => ({ ...current, [field]: event.currentTarget.value }));
  const signOut = async () => {
    try { await logout().unwrap(); }
    catch (requestError) {
      if (requestError?.status !== 401) {
        toast.error(requestError?.data?.message || "Unable to sign out.");
        return;
      }
    }
    clearSessionHints();
    dispatch(api.util.resetApiState());
    navigate("/admin/login", { replace: true });
  };
  const submit = async (event) => {
    event.preventDefault();
    setError("");
    try {
      const result = await createWorkspace({ ...values, slug: values.slug.trim().toLowerCase() }).unwrap();
      setValues(initialValues);
      close();
      toast.success("Workspace created.");
      if (result.workspace?._id) navigate(`/admin/workspaces/${result.workspace._id}`);
    } catch (requestError) {
      setError(requestError?.data?.message || "Unable to create the workspace.");
    }
  };

  return (
    <div className="admin-dashboard">
      <aside className={`admin-sidebar${sidebarOpen ? " is-open" : ""}`}>
        <Link to="/admin" className="admin-brand"><span className="admin-brand-mark"><Boxes size={19} /></span><span>clothshop</span></Link>
        <div className="admin-nav-label">GENERAL</div>
        <nav className="admin-nav" aria-label="Admin navigation">
          {navItems.map(({ label, icon, active, href }) => <a key={label} href={href || "#"} onClick={(event) => { if (!href) event.preventDefault(); setSidebarOpen(false); }} className={`admin-nav-link${active ? " active" : ""}`}>{createElement(icon, { size: 18, strokeWidth: 1.8 })}<span>{label}</span>{label === "Reviews" && <span className="admin-nav-count">02</span>}</a>)}
        </nav>
        <div className="admin-nav-label account-label">ACCOUNT</div>
        <nav className="admin-nav" aria-label="Account navigation">
          <a href="#settings" className="admin-nav-link"><Settings size={18} strokeWidth={1.8} /><span>Settings</span></a>
          <a href="#help" className="admin-nav-link"><CircleHelp size={18} strokeWidth={1.8} /><span>Help</span></a>
          <button type="button" disabled={isSigningOut} className="admin-nav-link admin-logout" onClick={signOut}><LogOut size={18} strokeWidth={1.8} /><span>{isSigningOut ? "Signing out…" : "Sign out"}</span></button>
        </nav>
        <div className="admin-sidebar-foot">Store workspace · {selectedWorkspace?.name || "Overview"}</div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <Button className="admin-mobile-menu" variant="subtle" color="dark" onClick={() => setSidebarOpen((value) => !value)} aria-label="Toggle admin menu"><Menu size={20} /></Button>
          <div className="admin-search"><Search size={17} /><input aria-label="Search products" placeholder="Search products" onKeyDown={(event) => { if (event.key === "Enter") document.getElementById("products")?.scrollIntoView({ behavior: "smooth" }); }} /></div>
          <Group gap={10} className="admin-top-actions"><span className="admin-top-workspace">{selectedWorkspace?.name || "Admin workspace"}</span><span className="admin-avatar">{(selectedWorkspace?.name || "A").slice(0, 1).toUpperCase()}</span></Group>
        </header>

        <div className="admin-content">
          <div className="admin-heading-row">
            <div><Text className="admin-eyebrow">STORE ADMINISTRATION</Text><Title order={1} className="admin-heading">Welcome back{selectedWorkspace?.name ? `, ${selectedWorkspace.name}` : ""}!</Title><Text c="dimmed" size="sm">Here’s an overview of your store workspace.</Text></div>
            <Group gap="sm"><Button variant="default" rightSection={<ChevronDown size={15} />} className="admin-period">{workspaces.length ? `${workspaces.length} workspace${workspaces.length === 1 ? "" : "s"}` : "No workspaces"}</Button><Button color="dark" leftSection={<Plus size={16} />} onClick={open}>Create workspace</Button></Group>
          </div>

          {isLoading ? <LoadingState label="Loading your workspace" /> : isError ? <ErrorAlert title="Workspaces could not load" onRetry={refetch} /> : <>
            {workspaces.length > 1 && <ScrollArea type="never" mb="md"><Group wrap="nowrap" gap="xs">{workspaces.map((workspace) => <Button key={workspace._id} component={Link} to={`/admin/workspaces/${workspace._id}`} variant="light" color="dark" size="xs">{workspace.name}</Button>)}</Group></ScrollArea>}
            <SimpleGrid cols={{ base: 1, xs: 2, xl: 4 }} spacing="md" className="admin-stat-grid">
              <StatCard label="Workspaces" value={workspaces.length} note="Store spaces you manage" tone="peach" icon={Boxes} />
              <StatCard label="Products" value={productsLoading ? "—" : products.length} note="In your workspace catalogue" tone="sage" icon={ShoppingBag} />
              <StatCard label="Inventory units" value={productsLoading ? "—" : stockCount.toLocaleString()} note="Units currently in stock" tone="blue" icon={Warehouse} />
              <StatCard label="Workspace status" value={selectedWorkspace?.status || "Ready"} note={selectedWorkspace ? `/${selectedWorkspace.slug}` : "Create your first workspace"} tone="rose" icon={LayoutDashboard} />
            </SimpleGrid>

            <div className="admin-panels-row" id="inventory">
              <Paper className="admin-panel admin-inventory-panel" withBorder>
                <div className="admin-panel-heading"><div><Title order={2}>Inventory overview</Title><Text size="xs" c="dimmed">Stock levels across your selected workspace</Text></div><Badge color="gray" variant="light">{selectedWorkspace?.name || "No workspace"}</Badge></div>
                {productsLoading ? <LoadingState label="Loading inventory" /> : productsError ? <ErrorAlert title="Products could not load" onRetry={refetchProducts} /> : products.length ? <>
                  <div className="inventory-summary"><div><Text size="xs" c="dimmed">TOTAL UNITS</Text><Text className="inventory-total">{stockCount.toLocaleString()}</Text></div><div className="inventory-summary-side"><Text size="xs" c="dimmed">CATALOGUE ITEMS</Text><Text fw={600}>{products.length}</Text></div></div>
                  <div className="inventory-bars" aria-label="Product stock levels">{products.slice(0, 12).map((product, index) => <div className="inventory-bar-column" key={product._id} title={`${product.name}: ${product.stock ?? 0} in stock`}><div className="inventory-bar-track"><span style={{ height: `${Math.max(7, Math.round(((Number(product.stock) || 0) / Math.max(1, ...products.map((item) => Number(item.stock) || 0))) * 100))}%` }} className={`inventory-bar bar-${index % 4}`} /></div><span>{index + 1}</span></div>)}</div>
                  <div className="inventory-legend"><span><i className="legend-dot dot-dark" />Product stock</span><Text size="xs" c="dimmed">Showing up to 12 products</Text></div>
                </> : <div className="admin-empty"><Package size={25} /><Text fw={600}>Your workspace is ready</Text><Text size="sm" c="dimmed">Products added to this workspace will show here.</Text></div>}
              </Paper>

              <Paper className="admin-panel admin-products-panel" withBorder>
                <div className="admin-panel-heading"><div><Title order={2}>Highest stock</Title><Text size="xs" c="dimmed">Products with the most units available</Text></div><a href="#products" className="admin-more" aria-label="View all products">···</a></div>
                {productsLoading ? <Text size="sm" c="dimmed">Loading…</Text> : stockedProducts.length ? <Stack gap="md">{stockedProducts.map((product) => <div className="stock-product" key={product._id}>{product.image || product.images?.[0] ? <Image src={product.image || product.images[0]} alt="" className="stock-product-image" /> : <ThemeIcon className="stock-product-image" variant="light" color="gray"><Package size={20} /></ThemeIcon>}<div className="stock-product-info"><Text size="sm" fw={600} lineClamp={1}>{product.name}</Text><Text size="xs" c="dimmed">{formatPrice(product.price)}</Text></div><Badge variant="light" color="gray">{product.stock ?? 0} units</Badge></div>)}</Stack> : <Text size="sm" c="dimmed">No products to show yet.</Text>}
              </Paper>
            </div>

            <div className="admin-panels-row admin-lower-row" id="products">
              <Paper className="admin-panel admin-orders-panel" withBorder>
                <div className="admin-panel-heading"><div><Title order={2}>Workspace products</Title><Text size="xs" c="dimmed">Recently listed products in your catalogue</Text></div><Text size="xs" c="dimmed">{products.length} items</Text></div>
                {productsLoading ? <LoadingState label="Loading products" /> : productsError ? <ErrorAlert title="Products could not load" onRetry={refetchProducts} /> : recentProducts.length ? <ScrollArea><Table verticalSpacing="sm" highlightOnHover className="admin-products-table"><Table.Thead><Table.Tr><Table.Th>Product</Table.Th><Table.Th>Category</Table.Th><Table.Th>Price</Table.Th><Table.Th>Stock</Table.Th><Table.Th>Status</Table.Th></Table.Tr></Table.Thead><Table.Tbody>{recentProducts.map((product) => <Table.Tr key={product._id}><Table.Td><Group gap="sm" wrap="nowrap">{product.image || product.images?.[0] ? <Image src={product.image || product.images[0]} alt="" className="table-product-image" /> : <ThemeIcon className="table-product-image" variant="light" color="gray"><Package size={17} /></ThemeIcon>}<Text size="sm" fw={500} lineClamp={1}>{product.name}</Text></Group></Table.Td><Table.Td><Text size="xs" c="dimmed">{typeof product.category === "object" ? product.category?.name || "—" : product.category || "—"}</Text></Table.Td><Table.Td><Text size="sm">{formatPrice(product.price)}</Text></Table.Td><Table.Td><Text size="sm">{product.stock ?? 0}</Text></Table.Td><Table.Td><Badge color={Number(product.stock) > 0 ? "teal" : "red"} variant="light">{Number(product.stock) > 0 ? "In stock" : "Out of stock"}</Badge></Table.Td></Table.Tr>)}</Table.Tbody></Table></ScrollArea> : <div className="admin-empty"><Package size={25} /><Text fw={600}>No products yet</Text><Text size="sm" c="dimmed">Products added to this workspace will appear here.</Text></div>}
              </Paper>
              <Paper className="admin-panel admin-workspaces-panel" withBorder>
                <div className="admin-panel-heading"><div><Title order={2}>Your workspaces</Title><Text size="xs" c="dimmed">Quick access to your store spaces</Text></div><button className="admin-more" type="button" onClick={open} aria-label="Create a workspace">+</button></div>
                {workspaces.length ? <Stack gap="sm">{workspaces.slice(0, 4).map((workspace) => <Anchor component={Link} to={`/admin/workspaces/${workspace._id}`} key={workspace._id} className="workspace-quick-link"><span className="workspace-quick-icon"><Boxes size={18} /></span><span className="workspace-quick-name"><Text size="sm" fw={600} lineClamp={1}>{workspace.name}</Text><Text size="xs" c="dimmed">/{workspace.slug}</Text></span><Badge variant="light" color={workspace.status === "suspended" ? "red" : "teal"}>{workspace.status || "active"}</Badge></Anchor>)}</Stack> : <div className="admin-empty compact"><Text size="sm" c="dimmed">No workspaces created yet.</Text><Button size="xs" variant="light" color="dark" onClick={open}>Create workspace</Button></div>}
              </Paper>
            </div>
          </>}
        </div>
      </main>

      <Modal opened={opened} onClose={() => { close(); setError(""); }} title="Create a workspace" centered radius="lg">
        <form onSubmit={submit}><Stack>
          <Text size="sm" c="dimmed">Create a workspace to organize products for your store.</Text>
          <TextInput label="Workspace name" required maxLength={100} value={values.name} onChange={update("name")} />
          <TextInput label="Workspace address" description="Use lowercase letters, numbers and hyphens." required maxLength={80} value={values.slug} onChange={update("slug")} />
          <Textarea label="Description" maxLength={500} autosize minRows={2} value={values.description} onChange={update("description")} />
          <TextInput label="Logo URL" type="url" value={values.logo} onChange={update("logo")} />
          {error && <ErrorAlert message={error} />}
          <Button type="submit" color="dark" loading={isCreating}>Create workspace</Button>
        </Stack></form>
      </Modal>
    </div>
  );
}

function StatCard({ label, value, note, tone, icon }) {
  return <Paper className={`admin-stat-card tone-${tone}`} withBorder><div className="admin-stat-top"><Text size="xs">{label}</Text>{createElement(icon, { size: 17, strokeWidth: 1.7 })}</div><Text className="admin-stat-value">{value}</Text><div className="admin-stat-note"><span className="admin-status-dot" />{note}</div></Paper>;
}
