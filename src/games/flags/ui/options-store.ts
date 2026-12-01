"use client";

import { createStore } from "@/party/ui/store";

import { changeOptions, DEFAULT_OPTIONS, parseOptions, type Options } from "../logic/options";

const OPTIONS_KEY = "games:flags:options:v1";

const options = createStore<Options, Partial<Options>>(OPTIONS_KEY, parseOptions, changeOptions, DEFAULT_OPTIONS);

/** The start screen's last picks, and the Sound switch (Settings, opened from the game). */
export const useOptions = options.useStore;
export const setOptions = options.act;
