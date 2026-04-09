import { getAdmin } from "@/actions";
import { CreateAdminButton } from "@/components/create-admin-button";
import { Suspense } from "react";

const RegisterContent = async () => {
  const admin = await getAdmin();

  return (
    <>
      {admin ? (
        <>
          <p style={{ color: "red" }}>
            woops, it does not work on the first try, try it again
          </p>
          <p>admin: {admin}</p>
        </>
      ) : (
        <p>After creating it should redirect to Protected route</p>
      )}
      <p style={{ marginTop: "0.75rem" }}>
        {admin ? "AUTHORIZED" : "UNAUTHORIZED"}
      </p>
    </>
  );
};

const Register = () => {
  return (
    <>
      <h1>Register</h1>
      <CreateAdminButton />
      <Suspense fallback="loading...">
        <RegisterContent />
      </Suspense>
    </>
  );
};

export default Register;
