import Head from "next/head";
import { useRouter } from "next/router";
import {
  dehydrate,
  QueryClient,
  useQuery,
  type DehydratedState,
  keepPreviousData,
} from "@tanstack/react-query";
import type { GetServerSideProps } from "next";
import type { ClientError } from "graphql-request";

import MainLayout from "@/layouts/MainLayout";
import VAHeader from "@/components/va/VAHeader";
import VACharacters from "@/components/va/VACharacters";
import VAStaffRoles from "@/components/va/VAStaffRoles";
import GQLError from "@/components/generic/GQLError";
import NoData from "@/components/generic/NoData";

import { useNewURL } from "@/lib/hooks";
import { fetchStaff } from "@/lib/query/queryVoiceActor";
import { cleanStaffQuery, setPageCacheHeaders } from "@/lib/utils";
import { staffSchema } from "@/lib/validation";
import type { NextPageWithLayout } from "@/lib/types";

interface GSSP {
  dehydratedState: DehydratedState;
}

export const getServerSideProps = (async (context) => {
  const staff = staffSchema.safeParse(context.query);

  if (!staff.success) {
    console.error("Invalid queries:", staff.error);
    return {
      notFound: true,
    };
  }

  const queryClient = new QueryClient();
  const queryKey = ["staff", staff.data];
  await queryClient.prefetchQuery({
    queryKey,
    queryFn: async () => {
      return await fetchStaff(staff.data);
    },
  });

  const error = queryClient.getQueryState(queryKey)?.error;

  if (error) {
    console.error("Fetching error in the getServerSideProps:", error);
    return {
      notFound: true,
    };
  }

  setPageCacheHeaders(context.res, context.query, 3600);

  return {
    props: {
      dehydratedState: dehydrate(queryClient),
    },
  };
}) satisfies GetServerSideProps<GSSP>;

const VoiceActor: NextPageWithLayout = () => {
  const router = useRouter();

  const staffQuery = staffSchema.parse(router.query);
  const searchParams = cleanStaffQuery(staffQuery);

  useNewURL(searchParams);

  const {
    data: staff,
    error,
    isError,
    isPlaceholderData,
  } = useQuery({
    refetchOnWindowFocus: false,
    placeholderData: keepPreviousData,
    retry: 1,
    queryKey: ["staff", staffQuery],
    queryFn: async () => {
      return fetchStaff(staffQuery);
    },
  });

  if (isError) {
    const err = error as ClientError;
    return <GQLError err={err} />;
  }

  if (!staff) {
    return <NoData />;
  }

  const title = staff.name?.full ? `${staff.name.full} | NextAni` : "NextAni";

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta
          name="description"
          content={
            staff.description || `Voice actor description with ID ${staff.id}`
          }
        />
        <meta
          name="keywords"
          content={`nextani database, ${staff.name?.full || ""}`}
        />
      </Head>

      <VAHeader staff={staff} />

      <div
        className={`container mx-auto my-10 flex flex-col gap-20 px-5 ${
          isPlaceholderData && "opacity-50"
        }`}
      >
        {staff.characterMedia && (
          <VACharacters
            characterMedia={staff.characterMedia}
            isPlaceholderData={isPlaceholderData}
          />
        )}

        {staff.staffMedia && (
          <VAStaffRoles
            staffRole={staff.staffMedia}
            isPlaceholderData={isPlaceholderData}
          />
        )}
      </div>
    </>
  );
};

VoiceActor.getLayout = function getLayout(page) {
  return <MainLayout>{page}</MainLayout>;
};

export default VoiceActor;
