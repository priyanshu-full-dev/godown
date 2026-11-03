import ProductsPageContainer from '@/components/products/ProductsPageContainer';

export default async function CategoryProductsPage({
  params
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const decodedCategory = decodeURIComponent(category);

  return <ProductsPageContainer categoryName={decodedCategory} />;
}

