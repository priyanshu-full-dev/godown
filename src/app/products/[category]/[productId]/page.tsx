import ProductsPageContainer from '@/components/products/ProductsPageContainer';

export default async function ProductDetailPage({
  params
}: {
  params: Promise<{ category: string; productId: string }>;
}) {
  const { category, productId } = await params;
  const decodedCategory = decodeURIComponent(category);
  const decodedProductId = decodeURIComponent(productId);

  return (
    <ProductsPageContainer
      categoryName={decodedCategory}
      productId={decodedProductId}
    />
  );
}
