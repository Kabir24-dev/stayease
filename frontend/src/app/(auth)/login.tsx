import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "expo-router";
import { Controller, useForm } from "react-hook-form";
import { Alert, StyleSheet, Text } from "react-native";
import { z } from "zod";
import { AuthInput, AuthScreen } from "../../components/AuthUI";
import Button from "../../components/Button";
import { useAuth } from "../../context/AuthContext";
import { errorText } from "../../services/api";
import { colors, family } from "../../theme";

const schema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(6, "At least 6 characters"),
});

export default function Login() {
  const { login } = useAuth();
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  const submit = handleSubmit(async (v) => {
    try {
      await login(v.email, v.password);
    } catch (e) {
      Alert.alert("Login failed", errorText(e));
    }
  });

  return (
    <AuthScreen title="Welcome back" subtitle="Stay well. Spend less.">
      <Controller
        control={control}
        name="email"
        render={({ field, fieldState }) => (
          <AuthInput
            icon="mail-outline"
            placeholder="Email"
            value={field.value}
            onChangeText={field.onChange}
            error={fieldState.error?.message}
            autoCapitalize="none"
            keyboardType="email-address"
          />
        )}
      />
      <Controller
        control={control}
        name="password"
        render={({ field, fieldState }) => (
          <AuthInput
            icon="lock-closed-outline"
            placeholder="Password"
            secure
            value={field.value}
            onChangeText={field.onChange}
            error={fieldState.error?.message}
            autoCapitalize="none"
          />
        )}
      />
      <Button
        title="Login"
        icon="log-in-outline"
        loading={isSubmitting}
        onPress={submit}
      />
      <Link href="/forgot-password" style={s.link}>
        Forgot password?
      </Link>
      <Link href="/register" style={s.link}>
        New here?{" "}
        <Text style={{ fontFamily: family.bold }}>Create account</Text>
      </Link>
    </AuthScreen>
  );
}

const s = StyleSheet.create({
  link: {
    textAlign: "center",
    color: colors.primary,
    fontFamily: family.regular,
  },
});
