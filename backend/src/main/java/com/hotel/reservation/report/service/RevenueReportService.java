package com.hotel.reservation.report.service;

import com.hotel.reservation.report.dto.RevenueReportPeriod;
import com.hotel.reservation.report.dto.RevenueReportRow;
import com.hotel.reservation.report.repository.RevenueReportRepository;
import com.hotel.reservation.shared.exception.BadRequestException;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;

@Service
public class RevenueReportService {

    private final RevenueReportRepository revenueReportRepository;

    public RevenueReportService(RevenueReportRepository revenueReportRepository) {
        this.revenueReportRepository = revenueReportRepository;
    }

    public List<RevenueReportRow> topRevenueRooms(String periodType, Integer year, Integer quarter, Integer month, LocalDate date) {
        RevenueReportPeriod resolvedPeriod = RevenueReportPeriod.from(periodType);
        validate(resolvedPeriod, year, quarter, month, date);
        return revenueReportRepository.findTopRevenueRooms(resolvedPeriod, year, quarter, month, date);
    }

    private void validate(RevenueReportPeriod period, Integer year, Integer quarter, Integer month, LocalDate date) {
        switch (period) {
            case YEAR -> requireYear(year);
            case QUARTER -> {
                if (quarter != null && year == null) {
                    throw new BadRequestException("Year is required when quarter is provided.");
                }
                if (quarter != null && (quarter < 1 || quarter > 4)) {
                    throw new BadRequestException("Quarter must be between 1 and 4.");
                }
            }
            case MONTH -> {
                requireYear(year);
                if (month == null) {
                    throw new BadRequestException("Month is required for the monthly report.");
                }
                if (month < 1 || month > 12) {
                    throw new BadRequestException("Month must be between 1 and 12.");
                }
            }
            case DAY -> {
                if (date == null) {
                    throw new BadRequestException("Date is required for the daily report.");
                }
            }
        }
    }

    private void requireYear(Integer year) {
        if (year == null) {
            throw new BadRequestException("Year is required for this report.");
        }
    }
}
