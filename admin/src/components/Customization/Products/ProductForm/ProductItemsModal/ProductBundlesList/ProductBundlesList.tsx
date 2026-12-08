'use client';

import { getAllAvailableBundles } from '@/api/customization/bundle/getAvaibleBundles.api';
import { BundleCard } from '@/components/Customization/BundleCard/BundleCard';
import { ItemsListPaginatedWrapper } from '@/components/Customization/ItemsListPaginatedWrapper/ItemsListPaginatedWrapper';
import { QUERY_KEYS } from '@/config/queryClient.config';
import { Bundle, ProductType } from '@shared/types';
import { Button } from '@shared/ui';
import { FieldValues, Path, PathValue, useFormContext } from 'react-hook-form';
import { ProductItemModalProps } from '../ProductItemsModal';

type AvailableBundle = NonNullable<
	Awaited<ReturnType<typeof getAllAvailableBundles>>['items'][number]
>;

export const ProductBundlesList = <T extends FieldValues>({
	handleSelectItem,
}: ProductItemModalProps) => {
	const { setValue, watch } = useFormContext<T>();
	const bundleId = watch('bundleId' as Path<T>);

	const handleSelect = (bundle: Bundle) => {
		setValue('bundleId' as Path<T>, bundle.id as PathValue<T, Path<T>>);
		setValue('itemId' as Path<T>, undefined as PathValue<T, Path<T>>);
		handleSelectItem({
			id: bundle.id,
			bundle,
			type: ProductType.BUNDLE,
			item: null,
			itemType: null,
		});
	};

	return (
		<ItemsListPaginatedWrapper<AvailableBundle>
			queryFn={({ language: _l, ...params }) => getAllAvailableBundles(params)}
			queryKey={({ language: _l, ...params }) =>
				QUERY_KEYS.customization.bundle.listAvailable(params)
			}
			isModal
			itemCard={(bundle) => (
				<BundleCard
					bundle={bundle}
					actions={
						<Button
							variant="contained"
							color={bundleId === bundle.id ? 'primary' : 'secondary'}
							fullWidth
							onClick={() => handleSelect(bundle)}
						>
							{bundleId === bundle.id ? 'Selected' : 'Select'}
						</Button>
					}
				/>
			)}
		/>
	);
};
