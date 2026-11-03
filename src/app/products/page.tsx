import ProductsPageContainer from '@/components/products/ProductsPageContainer';

export default async function ProductsPage({
  searchParams
}: {
  searchParams?: Promise<{ category?: string }>;
}) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const categoryName = resolvedSearchParams?.category 
    ? decodeURIComponent(resolvedSearchParams.category) 
    : undefined;

  return <ProductsPageContainer categoryName={categoryName} />;
}
