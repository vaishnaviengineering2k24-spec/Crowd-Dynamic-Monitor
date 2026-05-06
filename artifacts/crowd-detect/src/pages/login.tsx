import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { useLogin, LoginBodyRole } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Activity } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const formSchema = z.object({
  phone: z.string().min(10, { message: "Phone number must be at least 10 digits" }),
  name: z.string().min(2, { message: "Name must be at least 2 characters" }),
  role: z.enum(["admin", "field", "public"] as const),
});

export default function Login() {
  const [, setLocation] = useLocation();
  const { user, setUser, isLoading } = useAuth();
  const { toast } = useToast();
  const loginMutation = useLogin();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      phone: "",
      name: "",
      role: "field",
    },
  });

  useEffect(() => {
    if (!isLoading && user) {
      setLocation(user.role === "public" ? "/reports" : "/");
    }
  }, [user, isLoading, setLocation]);

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      const response = await loginMutation.mutateAsync({
        data: values,
      });
      setUser(response);
      toast({
        title: "Login Successful",
        description: `Welcome back, ${response.name}`,
      });
      setLocation(response.role === "public" ? "/reports" : "/");
    } catch (error) {
      toast({
        title: "Login Failed",
        description: "Please check your credentials and try again.",
        variant: "destructive",
      });
    }
  };

  if (isLoading || user) {
    return null;
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative z-10">
      <Card className="w-full max-w-md border-border bg-card/80 backdrop-blur-xl shadow-2xl">
        <CardHeader className="space-y-1 flex flex-col items-center pb-6">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4 ring-1 ring-primary/20">
            <Activity className="w-8 h-8 text-destructive" />
          </div>
          <CardTitle className="text-3xl font-bold tracking-tight">CrowdSense</CardTitle>
          <CardDescription className="text-center text-muted-foreground">
            Live Crowd Detection & Safety Command Center
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name</FormLabel>
                    <FormControl>
                      <Input placeholder="John Doe" className="bg-background" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone Number</FormLabel>
                    <FormControl>
                      <Input placeholder="+1 234 567 8900" className="bg-background" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="role"
                render={({ field }) => (
                  <FormItem className="space-y-3">
                    <FormLabel>Access Level</FormLabel>
                    <FormControl>
                      <RadioGroup
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        className="flex flex-col space-y-1"
                      >
                        <FormItem className="flex items-center space-x-3 space-y-0 rounded-md border border-border p-3 hover:bg-accent cursor-pointer transition-colors">
                          <FormControl>
                            <RadioGroupItem value="admin" />
                          </FormControl>
                          <FormLabel className="font-normal flex-1 cursor-pointer">
                            Administrator
                            <span className="block text-xs text-muted-foreground">Full command center access</span>
                          </FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center space-x-3 space-y-0 rounded-md border border-border p-3 hover:bg-accent cursor-pointer transition-colors">
                          <FormControl>
                            <RadioGroupItem value="field" />
                          </FormControl>
                          <FormLabel className="font-normal flex-1 cursor-pointer">
                            Field Officer
                            <span className="block text-xs text-muted-foreground">On-ground monitoring & reports</span>
                          </FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center space-x-3 space-y-0 rounded-md border border-border p-3 hover:bg-accent cursor-pointer transition-colors">
                          <FormControl>
                            <RadioGroupItem value="public" />
                          </FormControl>
                          <FormLabel className="font-normal flex-1 cursor-pointer">
                            Public
                            <span className="block text-xs text-muted-foreground">Submit safety reports only</span>
                          </FormLabel>
                        </FormItem>
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button
                type="submit"
                className="w-full font-bold tracking-wide h-12"
                disabled={loginMutation.isPending}
              >
                {loginMutation.isPending ? "AUTHENTICATING..." : "INITIATE SECURE LOGIN"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
