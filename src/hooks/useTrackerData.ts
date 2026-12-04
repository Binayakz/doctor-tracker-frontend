'use client';

import {useCallback, useEffect, useRef, useState} from 'react';
import {api, demoMode} from '@/lib/api';
import {demoDashboard, demoDoctors, demoPatients} from '@/lib/demo';
import type {Admin, Dashboard, Doctor, Patient} from '@/lib/types';
import type {Section} from '@/lib/tracker-ui-types';

type TrackerDataOptions = {
    admin: Admin | null;
    section: Section;
    searchQuery: string;
    conditionFilter: string;
    specializationFilter: string;
    dateFrom: string;
    dateTo: string;
    page: number;
    onUnauthorized: () => void;
    onApiConnectionChange: (connected: boolean) => void;
};

export function useTrackerData({
                                   admin,
                                   section,
                                   searchQuery,
                                   conditionFilter,
                                   specializationFilter,
                                   dateFrom,
                                   dateTo,
                                   page,
                                   onUnauthorized,
                                   onApiConnectionChange
                               }: TrackerDataOptions) {
    const pageSize = 8;
    const loadVersion = useRef(0);
    const [rows, setRows] = useState<Doctor[]>([]);
    const [directoryDoctors, setDirectoryDoctors] = useState<Doctor[]>(demoMode ? demoDoctors : []);
    const [specializations, setSpecializations] = useState<string[]>(
        demoMode
            ? Array.from(new Set(demoDoctors.map((doctor) => doctor.specialization))).sort()
            : [],
    );
    const specializationsLoaded = useRef(demoMode);
    const initialConditions = () => demoMode
        ? Array.from(new Set(demoPatients.map((patient) => patient.condition))).sort()
        : [];
    const [availableConditions, setAvailableConditions] = useState<string[]>(initialConditions());
    const conditionCache = useRef<string[]>(initialConditions());
    const conditionsLoaded = useRef(demoMode);
    const [patients, setPatients] = useState<Patient[]>([]);
    const [dashboard, setDashboard] = useState<Dashboard>(
        demoMode
            ? demoDashboard()
            : {
                totals: {doctors: 0, patients: 0},
                patientsPerDoctor: [],
                daily: {patients: [], doctors: []},
            },
    );
    const [total, setTotal] = useState(0);
    const [pages, setPages] = useState(1);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');


    const load = useCallback(async () => {
        // Ignore stale responses if a newer search or filter has already started loading.
        const version = ++loadVersion.current;
        setBusy(true);
        setError('');
        try {
            if (demoMode) {
                setAvailableConditions(Array.from(new Set(demoPatients.map((patient) => patient.condition))).sort());
                const inRange = (createdAt: string) => {
                    const date = createdAt.slice(0, 10);
                    const afterStart = !dateFrom || date >= dateFrom;
                    const beforeEnd = !dateTo || date <= dateTo;

                    return afterStart && beforeEnd;
                };
                const from = (page - 1) * pageSize;
                if (section === 'Doctors') {
                    const demoDoctorRows = demoDoctors.map((doctor) => ({
                        ...doctor,
                        patientCount: demoPatients.filter((patient) => patient.doctor === doctor._id).length
                    }));
                    const matching = demoDoctorRows.filter((doctor) => {
                        const searchableText = `${doctor.name} ${doctor.specialization} ${doctor.hospital}`
                            .toLowerCase();
                        const matchesSearch = searchableText.includes(searchQuery.toLowerCase());
                        const matchesSpecialty = !specializationFilter
                            || doctor.specialization === specializationFilter;

                        return matchesSearch && matchesSpecialty && inRange(doctor.createdAt);
                    });
                    setRows(matching.slice(from, from + pageSize));
                    setTotal(matching.length);
                    setPages(Math.max(1, Math.ceil(matching.length / pageSize)));
                } else {
                    const matching = demoPatients.filter((patient) => {
                        const searchableText = `${patient.name} ${patient.condition}`.toLowerCase();
                        const matchesSearch = searchableText.includes(searchQuery.toLowerCase());
                        const matchesCondition = !conditionFilter || patient.condition === conditionFilter;

                        return matchesSearch && matchesCondition && inRange(patient.createdAt);
                    });
                    setPatients(matching.slice(from, from + pageSize));
                    setTotal(matching.length);
                    setPages(Math.max(1, Math.ceil(matching.length / pageSize)));
                }
                setDashboard(demoDashboard());
                setBusy(false);
                return;
            }
            if (section === 'Overview') {
                const [summary, recentDoctors] = await Promise.all([api.dashboard(), api.doctors({page: 1, limit: 4})]);
                if (version !== loadVersion.current) return;
                setDashboard(summary);
                setDirectoryDoctors(recentDoctors.items);
            }
            if (section === 'Doctors') {
                const result = await api.doctors({
                    page,
                    limit: pageSize,
                    search: searchQuery,
                    specialization: specializationFilter,
                    from: dateFrom,
                    to: dateTo
                });
                if (version !== loadVersion.current) return;
                setRows(result.items);
                setTotal(result.total);
                setPages(Math.max(1, result.pages));
            }
            if (section === 'Patients') {
                const conditionsRequest = conditionsLoaded.current
                    ? Promise.resolve(conditionCache.current)
                    : api.patientConditions().then((values) => {
                        conditionCache.current = values;
                        conditionsLoaded.current = true;
                        return values;
                    });
                const [result, conditions] = await Promise.all([api.patients({
                    page,
                    limit: pageSize,
                    search: searchQuery,
                    condition: conditionFilter,
                    from: dateFrom,
                    to: dateTo
                }), conditionsRequest]);
                if (version !== loadVersion.current) return;
                setPatients(result.items);
                setTotal(result.total);
                setPages(Math.max(1, result.pages));
                setAvailableConditions(conditions);
            }
            if (!demoMode && version === loadVersion.current) onApiConnectionChange(true);
        } catch (cause) {
            if (version !== loadVersion.current) return;
            onApiConnectionChange(false);
            const message = cause instanceof Error ? cause.message : 'Could not load records';
            if (message.includes('401') || message.toLowerCase().includes('authentication') || message.toLowerCase().includes('session')) onUnauthorized();
            else setError(message);
        } finally {
            if (version === loadVersion.current) setBusy(false);
        }
    }, [section, searchQuery, conditionFilter, specializationFilter, dateFrom, dateTo, page, onUnauthorized]);

    useEffect(() => {
        if (!admin || section !== 'Doctors' || specializationsLoaded.current) return;
        specializationsLoaded.current = true;
        api.doctorSpecializations().then(setSpecializations).catch(() => {
            specializationsLoaded.current = false;
        });
    }, [admin, section]);

    useEffect(() => {
        if (admin) void load();
    }, [admin, load]);

    return {
        rows,
        directoryDoctors,
        specializations,
        setSpecializations,
        availableConditions,
        patients,
        dashboard,
        setDashboard,
        total,
        pages,
        busy,
        error,
        load
    };
}
