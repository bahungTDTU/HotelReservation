package com.hotel.reservation.booking.service;

import com.hotel.reservation.booking.dto.AddOnServiceRequest;
import com.hotel.reservation.booking.dto.AddOnServiceResponse;
import com.hotel.reservation.booking.entity.AddOnService;
import com.hotel.reservation.booking.repository.AddOnServiceRepository;
import com.hotel.reservation.shared.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class AddOnServiceCatalogService {

    private final AddOnServiceRepository addOnServiceRepository;

    public AddOnServiceCatalogService(AddOnServiceRepository addOnServiceRepository) {
        this.addOnServiceRepository = addOnServiceRepository;
    }

    public List<AddOnServiceResponse> listActiveServices() {
        return addOnServiceRepository.findByActiveTrueOrderByNameAsc().stream()
                .map(this::toResponse)
                .toList();
    }

    public List<AddOnServiceResponse> listAllServices() {
        return addOnServiceRepository.findAllByOrderByActiveDescNameAsc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public AddOnServiceResponse createService(AddOnServiceRequest request) {
        AddOnService service = new AddOnService();
        applyRequest(service, request);
        if (request.active() == null) {
            service.setActive(true);
        }
        return toResponse(addOnServiceRepository.save(service));
    }

    @Transactional
    public AddOnServiceResponse updateService(Integer serviceId, AddOnServiceRequest request) {
        AddOnService service = addOnServiceRepository.findById(serviceId)
                .orElseThrow(() -> new ResourceNotFoundException("Add-on service not found"));
        applyRequest(service, request);
        return toResponse(addOnServiceRepository.save(service));
    }

    @Transactional
    public void deactivateService(Integer serviceId) {
        AddOnService service = addOnServiceRepository.findById(serviceId)
                .orElseThrow(() -> new ResourceNotFoundException("Add-on service not found"));
        service.setActive(false);
        addOnServiceRepository.save(service);
    }

    private void applyRequest(AddOnService service, AddOnServiceRequest request) {
        service.setName(request.name().trim());
        service.setDescription(request.description() == null ? "" : request.description().trim());
        service.setPrice(request.price() == null ? BigDecimal.ZERO : request.price());
        if (request.active() != null) {
            service.setActive(request.active());
        }
    }

    private AddOnServiceResponse toResponse(AddOnService service) {
        return new AddOnServiceResponse(
                service.getServiceId(),
                service.getName(),
                service.getDescription(),
                service.getPrice(),
                service.getActive()
        );
    }
}
